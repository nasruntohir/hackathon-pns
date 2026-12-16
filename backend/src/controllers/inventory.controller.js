const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const service = require("../services/inventory.service");

function requireText(value, label) {
  const text = String(value || "").trim();
  if (!text) throw new AppError(`${label} wajib diisi`, 400);
  return text;
}

function parseNumber(value, label, { min = 0, fallback } = {}) {
  if (value === undefined || value === null || value === "") {
    if (fallback !== undefined) return fallback;
    throw new AppError(`${label} wajib diisi`, 400);
  }

  const number = Number(value);

  if (!Number.isFinite(number) || number < min) {
    throw new AppError(`${label} harus angka >= ${min}`, 400);
  }

  return number;
}

function parseCreate(body) {
  return {
    kind: service.normalizeKind(body.kind, "item"),
    name: requireText(body.name, "Nama"),
    category: body.category ? String(body.category).trim() : null,
    unit: requireText(body.unit || "pcs", "Satuan"),
    quantity: parseNumber(body.quantity, "Jumlah", { fallback: 0 }),
    minimum: parseNumber(body.minimum, "Minimum stok", {
      fallback: 0,
    }),
    unitCost: parseNumber(
      body.unit_cost !== undefined ? body.unit_cost : body.unitCost,
      "Harga satuan",
      { fallback: 0 }
    ),
  };
}

function parsePatch(body) {
  const patch = {};

  if (body.kind !== undefined) {
    patch.kind = service.normalizeKind(body.kind, "item");
  }
  if (body.name !== undefined) {
    patch.name = requireText(body.name, "Nama");
  }
  if (body.category !== undefined) {
    patch.category = body.category
      ? String(body.category).trim()
      : null;
  }
  if (body.unit !== undefined) {
    patch.unit = requireText(body.unit, "Satuan");
  }
  if (body.quantity !== undefined) {
    patch.quantity = parseNumber(body.quantity, "Jumlah", {
      fallback: 0,
    });
  }
  if (body.minimum !== undefined) {
    patch.minimum = parseNumber(body.minimum, "Minimum stok", {
      fallback: 0,
    });
  }
  if (body.unit_cost !== undefined || body.unitCost !== undefined) {
    patch.unit_cost = parseNumber(
      body.unit_cost !== undefined ? body.unit_cost : body.unitCost,
      "Harga satuan",
      { fallback: 0 }
    );
  }
  if (body.is_active !== undefined) {
    patch.is_active = Boolean(body.is_active);
  }

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  return patch;
}

async function list(req, res) {
  const items = await service.listInventory({
    kind: req.query.kind ? String(req.query.kind) : undefined,
    lowStock: String(req.query.low_stock || "") === "1",
  });

  return ok(res, items);
}

async function detail(req, res) {
  return ok(res, await service.getInventoryById(req.params.id));
}

async function create(req, res) {
  const item = await service.createInventory(parseCreate(req.body));
  return ok(res, item, "Stok berhasil ditambahkan", 201);
}

async function update(req, res) {
  const item = await service.updateInventory(
    req.params.id,
    parsePatch(req.body)
  );

  return ok(res, item, "Stok berhasil diperbarui");
}

async function adjust(req, res) {
  const delta = Number(req.body.delta);

  if (!Number.isFinite(delta) || delta === 0) {
    throw new AppError("Perubahan stok harus angka dan tidak boleh 0", 400);
  }

  const item = await service.adjustInventory(
    req.params.id,
    delta,
    req.body.note
  );

  return ok(res, item, "Stok berhasil disesuaikan");
}

async function remove(req, res) {
  const item = await service.deactivateInventory(req.params.id);
  return ok(res, item, "Stok berhasil dihapus");
}

module.exports = { list, detail, create, update, adjust, remove };
