const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const financeService = require("./finance.service");

const INVENTORY_PATH = "inventory";
const KINDS = ["bahan", "item"];

function nowIso() {
  return new Date().toISOString();
}

function normalizeKind(value, fallback = "item") {
  const kind = String(value || "").trim().toLowerCase();
  return KINDS.includes(kind) ? kind : fallback;
}

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeItem(id, raw = {}) {
  const quantity = toNumber(
    raw.quantity !== undefined ? raw.quantity : raw.current,
    0
  );

  return {
    id,
    kind: normalizeKind(raw.kind, "item"),
    name: String(raw.name || "").trim(),
    category: raw.category ? String(raw.category).trim() : null,
    unit: String(raw.unit || "pcs").trim() || "pcs",
    quantity,
    minimum: toNumber(raw.minimum, 0),
    unit_cost: toNumber(
      raw.unit_cost !== undefined ? raw.unit_cost : raw.cost,
      0
    ),
    is_active: raw.is_active !== false,
    created_at: raw.created_at || null,
    updated_at: raw.updated_at || null,
  };
}

function stockStatus(item) {
  if (item.quantity <= 0) return "empty";
  if (item.minimum > 0 && item.quantity <= item.minimum) return "low";
  return "safe";
}

function processItem(item) {
  const status = stockStatus(item);

  return {
    ...item,
    status,
    stock_value: Math.round(item.quantity * item.unit_cost * 100) / 100,
    shortfall: Math.max(
      Math.ceil(item.minimum - item.quantity),
      0
    ),
  };
}

async function listInventory({ kind, lowStock } = {}) {
  const snapshot = await db.ref(INVENTORY_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, raw]) => normalizeItem(id, raw))
    .filter((item) => item.is_active !== false)
    .filter(
      (item) =>
        !kind ||
        item.kind === normalizeKind(kind, item.kind)
    )
    .map(processItem)
    .filter((item) => !lowStock || item.status !== "safe")
    .sort(
      (a, b) =>
        String(a.category || "").localeCompare(String(b.category || "")) ||
        String(a.name).localeCompare(String(b.name))
    );
}

async function getInventoryById(id) {
  const snapshot = await db
    .ref(`${INVENTORY_PATH}/${id}`)
    .once("value");

  if (!snapshot.exists()) {
    throw new AppError("Data stok tidak ditemukan", 404, "STOCK_NOT_FOUND");
  }

  return processItem(normalizeItem(id, snapshot.val()));
}

async function createInventory({
  kind,
  name,
  category,
  unit,
  quantity,
  minimum,
  unitCost,
}) {
  const ref = db.ref(INVENTORY_PATH).push();
  const timestamp = nowIso();

  const payload = {
    kind: normalizeKind(kind, "item"),
    name,
    category: category || null,
    unit: unit || "pcs",
    quantity: toNumber(quantity, 0),
    minimum: Math.max(toNumber(minimum, 0), 0),
    unit_cost: Math.max(toNumber(unitCost, 0), 0),
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  // Catat pembelian stok sebagai pengeluaran untuk laporan keuangan.
  await financeService.recordExpense({
    amount: payload.quantity * payload.unit_cost,
    category: payload.kind === "bahan" ? "Bahan Baku" : "Item Menu",
    description: `Pembelian ${payload.name} ${payload.quantity} ${payload.unit}`,
    refType: "inventory",
    refId: ref.key,
    meta: {
      material_id: ref.key,
      kind: payload.kind,
      quantity: payload.quantity,
      unit: payload.unit,
      unit_cost: payload.unit_cost,
    },
  });

  return processItem(normalizeItem(ref.key, payload));
}

async function updateInventory(id, patch) {
  const ref = db.ref(`${INVENTORY_PATH}/${id}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Data stok tidak ditemukan", 404, "STOCK_NOT_FOUND");
  }

  const current = normalizeItem(id, snapshot.val());
  const payload = { ...patch, updated_at: nowIso() };
  await ref.update(payload);

  const updated = normalizeItem(id, { ...snapshot.val(), ...payload });
  const addedQuantity = updated.quantity - current.quantity;

  // Jika stok bertambah lewat edit, selisihnya dianggap pembelian.
  if (addedQuantity > 0 && updated.unit_cost > 0) {
    await financeService.recordExpense({
      amount: addedQuantity * updated.unit_cost,
      category: updated.kind === "bahan" ? "Bahan Baku" : "Item Menu",
      description: `Penambahan ${updated.name} ${addedQuantity} ${updated.unit}`,
      refType: "inventory",
      refId: id,
      meta: {
        material_id: id,
        kind: updated.kind,
        quantity: addedQuantity,
        unit: updated.unit,
        unit_cost: updated.unit_cost,
      },
    });
  }

  return processItem(updated);
}

async function deactivateInventory(id) {
  const ref = db.ref(`${INVENTORY_PATH}/${id}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Data stok tidak ditemukan", 404, "STOCK_NOT_FOUND");
  }

  const payload = { is_active: false, updated_at: nowIso() };
  await ref.update(payload);

  return normalizeItem(id, { ...snapshot.val(), ...payload });
}

async function adjustInventory(id, delta, note) {
  const ref = db.ref(`${INVENTORY_PATH}/${id}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Data stok tidak ditemukan", 404, "STOCK_NOT_FOUND");
  }

  const current = normalizeItem(id, snapshot.val());
  const deltaValue = toNumber(delta, 0);
  const quantity = Math.max(current.quantity + deltaValue, 0);

  const payload = {
    quantity,
    updated_at: nowIso(),
    ...(note ? { last_note: note } : {}),
  };

  await ref.update(payload);

  // Penambahan stok (delta positif) dicatat sebagai pengeluaran.
  if (deltaValue > 0 && current.unit_cost > 0) {
    await financeService.recordExpense({
      amount: deltaValue * current.unit_cost,
      category: current.kind === "bahan" ? "Bahan Baku" : "Item Menu",
      description: `Penambahan ${current.name} ${deltaValue} ${current.unit}`,
      refType: "inventory",
      refId: id,
      meta: {
        material_id: id,
        kind: current.kind,
        quantity: deltaValue,
        unit: current.unit,
        unit_cost: current.unit_cost,
      },
    });
  }

  return processItem(normalizeItem(id, { ...snapshot.val(), ...payload }));
}

module.exports = {
  listInventory,
  getInventoryById,
  createInventory,
  updateInventory,
  deactivateInventory,
  adjustInventory,
  stockStatus,
  normalizeKind,
};
