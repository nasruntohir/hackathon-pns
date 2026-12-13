const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const { findById } = require("./member.service");

const ORDERS_PATH = "orders";
const MENUS_PATH = "menus";

function nowIso() {
  return new Date().toISOString();
}

async function createOrder({ memberId, items, notes }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError("items wajib diisi minimal 1 item", 400);
  }

  const normalized = [];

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

    normalized.push({
      menu_id: menuId,
      menu_name: menu.name,
      price,
      qty,
      subtotal: price * qty,
    });
  }

  const member = await findById(memberId);

  if (!member) {
    throw new AppError("Member tidak ditemukan", 404, "MEMBER_NOT_FOUND");
  }

  const total = normalized.reduce((sum, item) => sum + item.subtotal, 0);
  const ref = db.ref(ORDERS_PATH).push();
  const timestamp = nowIso();

  const payload = {
    member_id: String(memberId),
    member_name: member.name,
    items: normalized,
    total,
    status: "pending",
    notes: notes || null,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  return { id: ref.key, ...payload };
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

  const payload = { status, updated_at: nowIso() };
  await ref.update(payload);

  return { id: orderId, ...snapshot.val(), ...payload };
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

  const ref = db.ref(`${ORDERS_PATH}/${orderId}`);
  const payload = { status: "cancelled", updated_at: nowIso() };
  await ref.update(payload);

  return { ...order, ...payload };
}

module.exports = {
  createOrder,
  listOrders,
  getOrder,
  updateOrderStatus,
  cancelOrder,
};
