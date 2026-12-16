const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const RECIPES_PATH = "hppRecipes";
const OPERATIONAL_PATH = "operationalCosts";
const INVENTORY_PATH = "inventory";

function nowIso() {
  return new Date().toISOString();
}

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

async function readMaterials() {
  const snapshot = await db.ref(INVENTORY_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, raw]) => ({
      id,
      kind: String(raw.kind || "item").toLowerCase(),
      name: String(raw.name || "").trim(),
      unit: String(raw.unit || "pcs").trim() || "pcs",
      quantity: toNumber(
        raw.quantity !== undefined ? raw.quantity : raw.current,
        0
      ),
      unit_cost: toNumber(
        raw.unit_cost !== undefined ? raw.unit_cost : raw.cost,
        0
      ),
      is_active: raw.is_active !== false,
    }))
    .filter((item) => item.is_active && item.kind === "bahan");
}

async function listRecipes() {
  const snapshot = await db.ref(RECIPES_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, raw]) => ({
      menu_id: raw.menu_id || id,
      menu_name: raw.menu_name || "Tanpa nama",
      category: raw.category || null,
      price: toNumber(raw.price, 0),
      operational_cost:
        raw.operational_cost === null ||
        raw.operational_cost === undefined
          ? null
          : toNumber(raw.operational_cost, 0),
      ingredients: (Array.isArray(raw.ingredients)
        ? raw.ingredients
        : []
      ).map((ingredient) => ({
        material_id: String(ingredient.material_id || ""),
        name: ingredient.name || "",
        unit: ingredient.unit || "pcs",
        qty: toNumber(ingredient.qty, 0),
        unit_cost: toNumber(ingredient.unit_cost, 0),
      })),
      created_at: raw.created_at || null,
      updated_at: raw.updated_at || null,
    }))
    .sort((a, b) => a.menu_name.localeCompare(b.menu_name));
}

async function saveRecipe({
  menuId,
  menuName,
  category,
  price,
  ingredients,
  operationalCost,
}) {
  if (!menuId) {
    throw new AppError("menu_id wajib diisi", 400);
  }

  if (!Array.isArray(ingredients) || !ingredients.length) {
    throw new AppError(
      "Resep wajib memiliki minimal 1 bahan",
      400
    );
  }

  const materials = await readMaterials();
  const materialMap = new Map(materials.map((item) => [item.id, item]));

  const normalizedIngredients = ingredients.map((raw) => {
    const materialId = String(raw.material_id || raw.materialId || "");
    const material = materialMap.get(materialId);

    if (!material) {
      throw new AppError(
        "Bahan pada resep tidak ditemukan di stok bahan",
        400,
        "MATERIAL_NOT_FOUND"
      );
    }

    const qty = toNumber(raw.qty, 0);

    if (qty <= 0) {
      throw new AppError(
        `Jumlah bahan ${material.name} harus lebih dari 0`,
        400
      );
    }

    return {
      material_id: material.id,
      name: material.name,
      unit: material.unit,
      qty,
      unit_cost: material.unit_cost,
    };
  });

  const ref = db.ref(`${RECIPES_PATH}/${menuId}`);
  const snapshot = await ref.once("value");
  const timestamp = nowIso();

  const payload = {
    menu_id: menuId,
    menu_name: menuName || "Tanpa nama",
    category: category || null,
    price: toNumber(price, 0),
    ingredients: normalizedIngredients,
    operational_cost:
      operationalCost === null || operationalCost === undefined
        ? null
        : Math.max(toNumber(operationalCost, 0), 0),
    created_at: snapshot.exists()
      ? snapshot.val().created_at || timestamp
      : timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  return { ...payload };
}

async function deleteRecipe(menuId) {
  const ref = db.ref(`${RECIPES_PATH}/${menuId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Resep tidak ditemukan", 404, "RECIPE_NOT_FOUND");
  }

  await ref.remove();

  return { menu_id: menuId };
}

async function listOperationalCosts() {
  const snapshot = await db.ref(OPERATIONAL_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, raw]) => ({
      id,
      name: raw.name || "Biaya operasional",
      amount: toNumber(raw.amount, 0),
      period: raw.period || "bulanan",
      notes: raw.notes || null,
      is_active: raw.is_active !== false,
      created_at: raw.created_at || null,
      updated_at: raw.updated_at || null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function createOperationalCost({ name, amount, period, notes }) {
  const ref = db.ref(OPERATIONAL_PATH).push();
  const timestamp = nowIso();

  const payload = {
    name,
    amount: Math.max(toNumber(amount, 0), 0),
    period: period || "bulanan",
    notes: notes || null,
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  return { id: ref.key, ...payload };
}

async function updateOperationalCost(id, patch) {
  const ref = db.ref(`${OPERATIONAL_PATH}/${id}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Biaya operasional tidak ditemukan",
      404,
      "OPERATIONAL_COST_NOT_FOUND"
    );
  }

  const payload = { ...patch, updated_at: nowIso() };
  await ref.update(payload);

  return { id, ...snapshot.val(), ...payload };
}

async function deleteOperationalCost(id) {
  const ref = db.ref(`${OPERATIONAL_PATH}/${id}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Biaya operasional tidak ditemukan",
      404,
      "OPERATIONAL_COST_NOT_FOUND"
    );
  }

  await ref.remove();

  return { id };
}

// ==========================================
// RUMUS HPP
// HPP per item = total biaya bahan + biaya operasional per item
// Biaya bahan  = Σ (qty bahan pada resep × harga satuan bahan)
// Operasional  = biaya operasional bulanan / jumlah item
//                (atau nilai manual per item bila diisi)
// Margin       = harga jual − HPP
// ==========================================

async function calculateHpp({ allocation = "equal" } = {}) {
  const [materials, recipes, operationalCosts] = await Promise.all([
    readMaterials(),
    listRecipes(),
    listOperationalCosts(),
  ]);

  const materialMap = new Map(materials.map((item) => [item.id, item]));
  const activeCosts = operationalCosts.filter(
    (cost) => cost.is_active !== false
  );
  const totalOperational = activeCosts.reduce(
    (sum, cost) => sum + cost.amount,
    0
  );
  const activeRecipes = recipes.filter((recipe) =>
    recipe.ingredients.length
  );
  const equalShare = activeRecipes.length
    ? totalOperational / activeRecipes.length
    : 0;

  const rows = activeRecipes.map((recipe) => {
    const ingredientRows = recipe.ingredients.map((ingredient) => {
      const material = materialMap.get(ingredient.material_id);
      const qty = ingredient.qty;
      const unitCost = material
        ? material.unit_cost
        : ingredient.unit_cost;
      const subtotal = qty * unitCost;

      return {
        material_id: ingredient.material_id,
        name: material ? material.name : ingredient.name,
        unit: material ? material.unit : ingredient.unit,
        qty,
        unit_cost: round2(unitCost),
        subtotal: round2(subtotal),
        stock: material ? material.quantity : 0,
        available: Boolean(material),
      };
    });

    const materialCost = ingredientRows.reduce(
      (sum, ingredient) => sum + ingredient.subtotal,
      0
    );

    const operationalCost =
      allocation === "manual" && recipe.operational_cost !== null
        ? recipe.operational_cost
        : equalShare;

    const hpp = materialCost + operationalCost;
    const margin = recipe.price - hpp;

    return {
      menu_id: recipe.menu_id,
      menu_name: recipe.menu_name,
      category: recipe.category,
      price: round2(recipe.price),
      material_cost: round2(materialCost),
      operational_cost: round2(operationalCost),
      hpp: round2(hpp),
      margin: round2(margin),
      margin_percent:
        recipe.price > 0
          ? round2((margin / recipe.price) * 100)
          : 0,
      ingredients: ingredientRows,
    };
  });

  const totals = rows.reduce(
    (acc, row) => ({
      material_cost: acc.material_cost + row.material_cost,
      operational_cost: acc.operational_cost + row.operational_cost,
      hpp: acc.hpp + row.hpp,
      revenue: acc.revenue + row.price,
      margin: acc.margin + row.margin,
    }),
    {
      material_cost: 0,
      operational_cost: 0,
      hpp: 0,
      revenue: 0,
      margin: 0,
    }
  );

  const operationalBreakdown = activeCosts.map((cost) => ({
    ...cost,
    per_item:
      allocation === "manual"
        ? null
        : round2(
            activeRecipes.length
              ? cost.amount / activeRecipes.length
              : 0
          ),
  }));

  return {
    formula: {
      hpp: "HPP = Σ (qty bahan × harga satuan) + biaya operasional per item",
      material:
        "Biaya bahan = Σ (qty bahan pada resep × harga satuan bahan)",
      operational:
        "Biaya operasional per item = total biaya operasional bulanan ÷ jumlah item",
      margin: "Margin = harga jual − HPP",
    },
    allocation,
    total_operational: round2(totalOperational),
    equal_share: round2(equalShare),
    recipe_count: activeRecipes.length,
    operational_breakdown: operationalBreakdown,
    totals: {
      material_cost: round2(totals.material_cost),
      operational_cost: round2(totals.operational_cost),
      hpp: round2(totals.hpp),
      revenue: round2(totals.revenue),
      margin: round2(totals.margin),
    },
    rows,
  };
}

module.exports = {
  listRecipes,
  saveRecipe,
  deleteRecipe,
  listOperationalCosts,
  createOperationalCost,
  updateOperationalCost,
  deleteOperationalCost,
  calculateHpp,
  readMaterials,
};
