const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const orderService = require("../services/order.service");

const STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

function requireText(value, label) {
  const text = String(value || "").trim();
  if (!text) throw new AppError(`${label} wajib diisi`, 400);
  return text;
}

function parseStatus(value) {
  const status = String(value || "").trim();

  if (!STATUSES.includes(status)) {
    throw new AppError(
      `status harus salah satu dari: ${STATUSES.join(", ")}`,
      400
    );
  }

  return status;
}

async function create(req, res) {
  const orderType = String(req.body.order_type || "dine_in").trim();

  if (!["dine_in", "takeaway"].includes(orderType)) {
    throw new AppError("order_type harus dine_in atau takeaway", 400);
  }

  const tableNumber = String(req.body.table_number || "").trim();

  if (orderType === "dine_in" && !tableNumber) {
    throw new AppError("Nomor meja wajib diisi untuk pesanan Dine In", 400);
  }

  if (tableNumber && !/^[a-zA-Z0-9-]{1,10}$/.test(tableNumber)) {
    throw new AppError(
      "Nomor meja hanya boleh huruf, angka, atau tanda hubung (maks 10)",
      400
    );
  }

  const paymentMethod = String(req.body.payment_method || "cash").trim();

  if (!["cash", "qris"].includes(paymentMethod)) {
    throw new AppError("payment_method harus cash atau qris", 400);
  }

  const order = await orderService.createOrder({
    memberId: req.memberId,
    items: req.body.items,
    notes: req.body.notes,
    tableNumber: orderType === "dine_in" ? tableNumber : "",
    orderType,
    paymentMethod,
  });

  return ok(res, order, "Pesanan berhasil dibuat", 201);
}

async function listMine(req, res) {
  const status = req.query.status
    ? parseStatus(req.query.status)
    : undefined;

  const orders = await orderService.listOrders({
    memberId: req.memberId,
    status,
  });

  return ok(res, orders);
}

async function listAll(req, res) {
  const status = req.query.status
    ? parseStatus(req.query.status)
    : undefined;

  const orders = await orderService.listOrders({ status });
  return ok(res, orders);
}

async function detail(req, res) {
  const order = await orderService.getOrder(req.params.id, {
    memberId: req.memberId,
  });

  return ok(res, order);
}

async function updateStatus(req, res) {
  const order = await orderService.updateOrderStatus(
    req.params.id,
    parseStatus(req.body.status)
  );

  return ok(res, order, "Status pesanan berhasil diperbarui");
}

async function cancel(req, res) {
  const order = await orderService.cancelOrder(
    requireText(req.params.id, "id"),
    req.memberId
  );

  return ok(res, order, "Pesanan berhasil dibatalkan");
}

module.exports = { create, listMine, listAll, detail, updateStatus, cancel };
