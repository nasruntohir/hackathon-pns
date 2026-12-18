const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const { findById } = require("./member.service");
const {
  calculateOrderPoints,
  awardOrderPoints,
  reverseOrderPoints,
} = require("./points.service");

const ORDERS_PATH = "orders";
const MENUS_PATH = "menus";
const RECIPES_PATH = "hppRecipes";
const INVENTORY_PATH = "inventory";

function nowIso() {
  return new Date().toISOString();
}

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round2(value) {
  return Math.round(toNumber(value) * 100) / 100;
}

// ==========================================
// STOK PESANAN
// Saat pesanan dibuat: pcs menu dan bahan baku pada resep
// menu otomatis berkurang. Jika pesanan dibatalkan,
// stok dikembalikan seperti semula.
// ==========================================

async function restoreOrderStock(order) {
  if (!order?.stock_deducted || order.stock_restored) return order;

  const snapshot = order.stock_snapshot || {};
  const updates = {};
  const timestamp = nowIso();

  for (const [menuId, qty] of Object.entries(snapshot.menus || {})) {
    const current = await db.ref(`${MENUS_PATH}/${menuId}/stock`).once("value");
    updates[`${MENUS_PATH}/${menuId}/stock`] = round2(
      toNumber(current.val(), 0) + toNumber(qty, 0)
    );
    updates[`${MENUS_PATH}/${menuId}/updated_at`] = timestamp;
  }

  for (const [materialId, qty] of Object.entries(snapshot.materials || {})) {
    const current = await db
      .ref(`${INVENTORY_PATH}/${materialId}/quantity`)
      .once("value");
    updates[`${INVENTORY_PATH}/${materialId}/quantity`] = round2(
      toNumber(current.val(), 0) + toNumber(qty, 0)
    );
    updates[`${INVENTORY_PATH}/${materialId}/updated_at`] = timestamp;
  }

  updates[`${ORDERS_PATH}/${order.id}/stock_restored`] = true;
  updates[`${ORDERS_PATH}/${order.id}/updated_at`] = timestamp;

  await db.ref().update(updates);

  return { ...order, stock_restored: true };
}

async function reversePointsForCancelledOrder(order, status) {
  if (status !== "cancelled" || order.points_reversed) return null;

  const accruedPoints = Number(order.points_earned ?? order.points) || 0;
  if (accruedPoints <= 0) return null;

  return reverseOrderPoints({
    memberId: order.member_id,
    orderId: order.id,
    points: accruedPoints,
    reason: "Pesanan dibatalkan",
  });
}

async function createOrder({
  memberId,
  items,
  notes,
  tableNumber,
  orderType,
  paymentMethod,
}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError("items wajib diisi minimal 1 item", 400);
  }

  const normalized = [];
  const menusById = new Map();

  for (const raw of items) {
    const menuId = String(raw.menu_id || "").trim();
    const qty = Number(raw.qty);

    if (!menuId) throw new AppError("menu_id wajib diisi", 400);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new AppError("qty minimal 1 dan harus bilangan bulat", 400);
    }

    const snapshot = await db.ref(`${MENUS_PATH}/${menuId}`).once("value");
    const menu = snapshot.val();

    if (!menu) {
      throw new AppError(
        `Menu ${menuId} tidak ditemukan`,
        404,
        "MENU_NOT_FOUND"
      );
    }

    if (menu.is_available === false) {
      throw new AppError(
        `Menu ${menu.name} sedang tidak tersedia`,
        400,
        "MENU_UNAVAILABLE"
      );
    }

    const price = Number(menu.price) || 0;

    menusById.set(menuId, { id: menuId, ...menu });
    normalized.push({
      menu_id: menuId,
      menu_name: menu.name,
      category: menu.category || "",
      price,
      qty,
      subtotal: price * qty,
    });
  }

  const member = await findById(memberId);

  if (!member) {
    throw new AppError("Member tidak ditemukan", 404, "MEMBER_NOT_FOUND");
  }

  const [recipeSnapshot, inventorySnapshot] = await Promise.all([
    db.ref(RECIPES_PATH).once("value"),
    db.ref(INVENTORY_PATH).once("value"),
  ]);
  const recipes = recipeSnapshot.val() || {};
  const inventory = inventorySnapshot.val() || {};

  const menuQuantities = new Map();

  for (const line of normalized) {
    menuQuantities.set(
      line.menu_id,
      (menuQuantities.get(line.menu_id) || 0) + line.qty
    );
  }

  const updates = {};
  const stockSnapshot = { menus: {}, materials: {} };
  const materialNeeds = new Map();

  for (const [menuId, qty] of menuQuantities) {
    const menu = menusById.get(menuId);

    // Kurangi pcs menu bila stoknya dikelola.
    if (menu.stock !== undefined && menu.stock !== null) {
      const available = Math.max(toNumber(menu.stock, 0), 0);

      if (available < qty) {
        throw new AppError(
          `Stok ${menu.name} tidak cukup (sisa ${available} pcs)`,
          400,
          "MENU_OUT_OF_STOCK"
        );
      }

      updates[`${MENUS_PATH}/${menuId}/stock`] = available - qty;
      stockSnapshot.menus[menuId] = qty;
    }

    // Hitung kebutuhan bahan baku dari resep menu.
    const recipe = recipes[menuId];

    if (!recipe || !Array.isArray(recipe.ingredients)) continue;

    for (const ingredient of recipe.ingredients) {
      const materialId = String(ingredient.material_id || "");
      const need = toNumber(ingredient.qty, 0) * qty;

      if (!materialId || need <= 0) continue;

      const existing = materialNeeds.get(materialId) || {
        qty: 0,
        name: ingredient.name || materialId,
      };

      existing.qty += need;
      materialNeeds.set(materialId, existing);
    }
  }

  for (const [materialId, need] of materialNeeds) {
    const raw = inventory[materialId];

    if (!raw) {
      throw new AppError(
        `Bahan baku ${need.name} tidak ditemukan di stok`,
        400,
        "MATERIAL_NOT_FOUND"
      );
    }

    const current = toNumber(
      raw.quantity !== undefined ? raw.quantity : raw.current,
      0
    );

    if (current < need.qty) {
      throw new AppError(
        `Stok ${raw.name || need.name} tidak cukup (butuh ${round2(
          need.qty
        )}, sisa ${round2(current)})`,
        400,
        "MATERIAL_OUT_OF_STOCK"
      );
    }

    updates[`${INVENTORY_PATH}/${materialId}/quantity`] = round2(
      current - need.qty
    );
    stockSnapshot.materials[materialId] = round2(need.qty);
  }

  const total = normalized.reduce((sum, item) => sum + item.subtotal, 0);
  const pointResult = calculateOrderPoints(normalized);
  const ref = db.ref(ORDERS_PATH).push();
  const timestamp = nowIso();
  const hasStock =
    Object.keys(stockSnapshot.menus).length > 0 ||
    Object.keys(stockSnapshot.materials).length > 0;

  const payload = {
    member_id: String(memberId),
    member_name: member.name,
    items: normalized,
    total,
    points: pointResult.points,
    points_earned: pointResult.points,
    points_awarded: pointResult.points > 0,
    ...(pointResult.points > 0
      ? {
          points_breakdown: pointResult.breakdown,
          points_awarded_at: timestamp,
          points_reversed: false,
        }
      : {}),
    status: "pending",
    notes: notes || null,
    table_number: tableNumber || null,
    order_type: orderType || "dine_in",
    payment_method: paymentMethod || "cash",
    created_at: timestamp,
    updated_at: timestamp,
    ...(hasStock
      ? {
          stock_deducted: true,
          stock_snapshot: stockSnapshot,
          stock_restored: false,
        }
      : {}),
  };

  for (const menuId of Object.keys(stockSnapshot.menus)) {
    updates[`${MENUS_PATH}/${menuId}/updated_at`] = timestamp;
  }

  for (const materialId of Object.keys(stockSnapshot.materials)) {
    updates[`${INVENTORY_PATH}/${materialId}/updated_at`] = timestamp;
  }

  updates[`${ORDERS_PATH}/${ref.key}`] = payload;

  // Satu update multi-path: pesanan + pengurangan stok tersimpan bersamaan.
  await db.ref().update(updates);

  if (pointResult.points <= 0) {
    return { id: ref.key, ...payload };
  }

  try {
    const award = await awardOrderPoints({
      memberId,
      orderId: ref.key,
      items: normalized,
      createdAt: timestamp,
    });

    return {
      id: ref.key,
      ...payload,
      member_points_balance: award.points_balance,
      member_lifetime_points: award.lifetime_points,
      member_tier: award.tier,
    };
  } catch (error) {
    if (hasStock) {
      await restoreOrderStock({ id: ref.key, ...payload });
    }

    await db.ref(`${ORDERS_PATH}/${ref.key}`).remove().catch(() => {});
    throw error;
  }
}

async function listOrders({ memberId, status }) {
  const snapshot = await db.ref(ORDERS_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, item]) => ({ id, ...item }))
    .filter((order) => !memberId || String(order.member_id) === String(memberId))
    .filter((order) => !status || order.status === status)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

async function getOrder(orderId, { memberId } = {}) {
  const snapshot = await db.ref(`${ORDERS_PATH}/${orderId}`).once("value");

  if (!snapshot.exists()) {
    throw new AppError("Pesanan tidak ditemukan", 404, "ORDER_NOT_FOUND");
  }

  const order = { id: orderId, ...snapshot.val() };

  if (memberId && String(order.member_id) !== String(memberId)) {
    throw new AppError("Pesanan tidak ditemukan", 404, "ORDER_NOT_FOUND");
  }

  return order;
}

async function updateOrderStatus(orderId, status) {
  const ref = db.ref(`${ORDERS_PATH}/${orderId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Pesanan tidak ditemukan", 404, "ORDER_NOT_FOUND");
  }

  const order = { id: orderId, ...snapshot.val() };
  let restored = order;

  if (status === "cancelled") {
    restored = await restoreOrderStock(order);
  }

  const reversal = await reversePointsForCancelledOrder(order, status);
  const payload = {
    status,
    updated_at: nowIso(),
    ...(reversal
      ? {
          points: 0,
          points_reversed: true,
          points_reversed_at: reversal.reversed_at,
        }
      : {}),
  };
  await ref.update(payload);

  return {
    ...restored,
    ...payload,
    ...(reversal
      ? {
          points_balance_after: reversal.points_balance,
          lifetime_points_after: reversal.lifetime_points,
          member_tier: reversal.tier,
        }
      : {}),
  };
}

async function cancelOrder(orderId, memberId) {
  const order = await getOrder(orderId, { memberId });

  if (order.status !== "pending") {
    throw new AppError(
      "Pesanan hanya bisa dibatalkan saat status pending",
      400,
      "CANNOT_CANCEL"
    );
  }

  const restored = await restoreOrderStock(order);
  const reversal = await reversePointsForCancelledOrder(order, "cancelled");
  const ref = db.ref(`${ORDERS_PATH}/${orderId}`);
  const payload = {
    status: "cancelled",
    updated_at: nowIso(),
    ...(reversal
      ? {
          points: 0,
          points_reversed: true,
          points_reversed_at: reversal.reversed_at,
        }
      : {}),
  };
  await ref.update(payload);

  return {
    ...restored,
    ...payload,
    ...(reversal
      ? {
          points_balance_after: reversal.points_balance,
          lifetime_points_after: reversal.lifetime_points,
          member_tier: reversal.tier,
        }
      : {}),
  };
}

module.exports = {
  createOrder,
  listOrders,
  getOrder,
  updateOrderStatus,
  cancelOrder,
};
