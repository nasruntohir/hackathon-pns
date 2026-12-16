const db = require("../config/firebase");
const hppService = require("./hpp.service");

const ORDERS_PATH = "orders";
const CANCELLED = new Set(["cancelled", "canceled", "dibatalkan"]);

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clampInteger(value, fallback, min, max) {
  const number = Number(value);

  if (!Number.isFinite(number)) return fallback;

  return Math.min(Math.max(Math.round(number), min), max);
}

function normalizeOrderItems(raw) {
  const items = Array.isArray(raw.items) ? raw.items : [];

  return items
    .map((item) => {
      const productId = String(
        item.productId ||
          item.product_id ||
          item.menu_id ||
          item.menuId ||
          ""
      ).trim();
      const qty = toNumber(
        item.quantity !== undefined ? item.quantity : item.qty,
        0
      );
      const unitPrice = toNumber(
        item.price !== undefined
          ? item.price
          : qty > 0
            ? toNumber(item.subtotal, 0) / qty
            : 0,
        0
      );

      return {
        product_id: productId,
        name: String(
          item.name || item.menu_name || item.productName || ""
        ).trim(),
        qty,
        unit_price: unitPrice,
      };
    })
    .filter((item) => item.product_id && item.qty > 0);
}

function normalizeOrders(rawOrders) {
  return (Array.isArray(rawOrders) ? rawOrders : [])
    .map((raw) => {
      const dateText = raw.createdAt || raw.created_at || raw.date || "";
      const status = String(raw.status || "").toLowerCase();

      return {
        date: dateText,
        status,
        items: normalizeOrderItems(raw),
      };
    })
    .filter((order) => !CANCELLED.has(order.status))
    .filter((order) => order.items.length > 0);
}

async function readOrdersFromFirebase() {
  const snapshot = await db.ref(ORDERS_PATH).once("value");
  return Object.values(snapshot.val() || {});
}

async function forecast({
  orders,
  products,
  days = 7,
  historyDays = 30,
}) {
  const forecastDays = clampInteger(days, 7, 1, 365);
  const history = clampInteger(historyDays, 30, 1, 365);
  const source = Array.isArray(orders) ? orders : null;
  const rawOrders = source || (await readOrdersFromFirebase());
  const normalizedOrders = normalizeOrders(rawOrders);

  const productMap = new Map();

  for (const product of Array.isArray(products) ? products : []) {
    const id = String(product.id || "").trim();
    if (!id) continue;

    productMap.set(id, {
      name: String(product.name || "").trim(),
      price: toNumber(product.price, 0),
      category: product.category || null,
    });
  }

  const cutoff = Date.now() - history * 24 * 60 * 60 * 1000;
  const totalsByProduct = new Map();

  for (const order of normalizedOrders) {
    const time = Date.parse(order.date);

    if (!Number.isFinite(time) || time < cutoff) continue;

    for (const item of order.items) {
      const current = totalsByProduct.get(item.product_id) || {
        product_id: item.product_id,
        name: item.name,
        price: item.unit_price,
        qty: 0,
      };

      current.qty += item.qty;
      current.name = current.name || item.name;
      current.price = item.unit_price || current.price;
      totalsByProduct.set(item.product_id, current);
    }
  }

  const items = [...totalsByProduct.values()]
    .map((item) => {
      const product = productMap.get(item.product_id);
      const avgPerDay = item.qty / history;
      const predictedQty = avgPerDay > 0
        ? Math.max(Math.ceil(avgPerDay * forecastDays), 1)
        : 0;
      const price = product?.price || item.price || 0;

      return {
        product_id: item.product_id,
        name: product?.name || item.name || "Item",
        category: product?.category || null,
        price: round2(price),
        sold_qty: item.qty,
        avg_per_day: round2(avgPerDay),
        predicted_qty: predictedQty,
        predicted_revenue: round2(predictedQty * price),
      };
    })
    .sort((a, b) => b.predicted_qty - a.predicted_qty);

  const [recipes, materials] = await Promise.all([
    hppService.listRecipes(),
    hppService.readMaterials(),
  ]);

  const recipeMap = new Map(
    recipes.map((recipe) => [String(recipe.menu_id), recipe])
  );
  const predictedByProduct = new Map(
    items.map((item) => [item.product_id, item])
  );
  const materialMap = new Map(
    materials.map((material) => [material.id, material])
  );
  const requirementByMaterial = new Map();
  const mappedProducts = new Set();

  for (const recipe of recipes) {
    const prediction = predictedByProduct.get(
      String(recipe.menu_id)
    );

    if (!prediction || !recipe.ingredients.length) continue;

    mappedProducts.add(String(recipe.menu_id));

    for (const ingredient of recipe.ingredients) {
      const current = requirementByMaterial.get(
        ingredient.material_id
      ) || {
        material_id: ingredient.material_id,
        name: ingredient.name,
        unit: ingredient.unit,
        required: 0,
      };

      current.required += ingredient.qty * prediction.predicted_qty;
      requirementByMaterial.set(ingredient.material_id, current);
    }
  }

  const shopping = [...requirementByMaterial.values()]
    .map((requirement) => {
      const material = materialMap.get(requirement.material_id);
      const stock = material ? material.quantity : 0;
      const unitCost = material ? material.unit_cost : 0;
      const required = round2(requirement.required);
      const buyQty = Math.max(
        Math.ceil(required - stock),
        0
      );

      return {
        material_id: requirement.material_id,
        name: material ? material.name : requirement.name,
        unit: material ? material.unit : requirement.unit,
        stock,
        required,
        buy_qty: buyQty,
        unit_cost: round2(unitCost),
        subtotal: round2(buyQty * unitCost),
        available: Boolean(material),
      };
    })
    .sort((a, b) => b.subtotal - a.subtotal);

  const unmapped = items
    .filter((item) => !mappedProducts.has(item.product_id))
    .map((item) => ({
      product_id: item.product_id,
      name: item.name,
      predicted_qty: item.predicted_qty,
    }));

  return {
    period: {
      forecast_days: forecastDays,
      history_days: history,
      from: new Date(cutoff).toISOString(),
      to: new Date().toISOString(),
      order_count: normalizedOrders.length,
      data_source:
        source !== null ? "input" : "firebase",
    },
    items,
    shopping,
    unmapped_items: unmapped,
    totals: {
      predicted_units: items.reduce(
        (sum, item) => sum + item.predicted_qty,
        0
      ),
      predicted_revenue: round2(
        items.reduce(
          (sum, item) => sum + item.predicted_revenue,
          0
        )
      ),
      shopping_cost: round2(
        shopping.reduce((sum, item) => sum + item.subtotal, 0)
      ),
      shopping_items: shopping.filter((item) => item.buy_qty > 0)
        .length,
    },
  };
}

module.exports = { forecast };
