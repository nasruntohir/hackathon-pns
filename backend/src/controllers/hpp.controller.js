const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const service = require("../services/hpp.service");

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

async function listRecipes(req, res) {
  return ok(res, await service.listRecipes());
}

async function saveRecipe(req, res) {
  const recipe = await service.saveRecipe({
    menuId: requireText(req.body.menu_id || req.body.menuId, "menu_id"),
    menuName: requireText(
      req.body.menu_name || req.body.menuName,
      "Nama menu"
    ),
    category: req.body.category,
    price: parseNumber(req.body.price, "Harga jual", { fallback: 0 }),
    ingredients: req.body.ingredients,
    operationalCost:
      req.body.operational_cost !== undefined
        ? req.body.operational_cost
        : req.body.operationalCost,
  });

  return ok(res, recipe, "Resep HPP berhasil disimpan");
}

async function deleteRecipe(req, res) {
  return ok(
    res,
    await service.deleteRecipe(req.params.menuId),
    "Resep berhasil dihapus"
  );
}

async function listOperationalCosts(req, res) {
  return ok(res, await service.listOperationalCosts());
}

async function createOperationalCost(req, res) {
  const cost = await service.createOperationalCost({
    name: requireText(req.body.name, "Nama biaya"),
    amount: parseNumber(req.body.amount, "Jumlah biaya", {
      fallback: 0,
    }),
    period: req.body.period,
    notes: req.body.notes,
  });

  return ok(res, cost, "Biaya operasional berhasil ditambahkan", 201);
}

async function updateOperationalCost(req, res) {
  const patch = {};

  if (req.body.name !== undefined) {
    patch.name = requireText(req.body.name, "Nama biaya");
  }
  if (req.body.amount !== undefined) {
    patch.amount = parseNumber(req.body.amount, "Jumlah biaya", {
      fallback: 0,
    });
  }
  if (req.body.period !== undefined) {
    patch.period = req.body.period;
  }
  if (req.body.notes !== undefined) {
    patch.notes = req.body.notes;
  }
  if (req.body.is_active !== undefined) {
    patch.is_active = Boolean(req.body.is_active);
  }

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  return ok(
    res,
    await service.updateOperationalCost(req.params.id, patch),
    "Biaya operasional berhasil diperbarui"
  );
}

async function deleteOperationalCost(req, res) {
  return ok(
    res,
    await service.deleteOperationalCost(req.params.id),
    "Biaya operasional berhasil dihapus"
  );
}

async function summary(req, res) {
  const allocation = ["equal", "manual"].includes(
    String(req.query.allocation || "")
  )
    ? String(req.query.allocation)
    : "equal";

  return ok(res, await service.calculateHpp({ allocation }));
}

module.exports = {
  listRecipes,
  saveRecipe,
  deleteRecipe,
  listOperationalCosts,
  createOperationalCost,
  updateOperationalCost,
  deleteOperationalCost,
  summary,
};
