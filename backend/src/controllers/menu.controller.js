const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const menuService = require("../services/menu.service");

function requireText(value, label) {
  const text = String(value || "").trim();
  if (!text) throw new AppError(`${label} wajib diisi`, 400);
  return text;
}

function parsePrice(value, label) {
  const price = Number(value);

  if (!Number.isFinite(price) || price < 0) {
    throw new AppError(`${label} harus angka >= 0`, 400);
  }

  return price;
}

function parseStock(value) {
  const stock = Number(value);

  if (!Number.isInteger(stock) || stock < 0) {
    throw new AppError("stock (pcs) harus bilangan bulat >= 0", 400);
  }

  return stock;
}

// Bahan baku menu harus berasal dari stok yang sudah diinput
// di halaman Input Stok (divalidasi ulang oleh hpp.service).
function parseIngredients(value) {
  if (!Array.isArray(value)) {
    throw new AppError("ingredients harus berupa array", 400);
  }

  const normalized = value.map((raw) => {
    const materialId = String(
      raw?.material_id || raw?.materialId || ""
    ).trim();
    const qty = Number(raw?.qty);

    if (!materialId) {
      throw new AppError("material_id bahan wajib diisi", 400);
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      throw new AppError("Jumlah bahan harus lebih dari 0", 400);
    }

    return { material_id: materialId, qty };
  });

  if (!normalized.length) {
    throw new AppError("Tambahkan minimal 1 bahan baku untuk menu", 400);
  }

  return normalized;
}

function parseMenuPatch(body) {
  const patch = {};

  if (body.name !== undefined) patch.name = requireText(body.name, "name");
  if (body.description !== undefined) {
    patch.description = body.description ? String(body.description).trim() : null;
  }
  if (body.price !== undefined) patch.price = parsePrice(body.price, "price");
  if (body.category !== undefined) {
    patch.category = body.category ? String(body.category).trim() : null;
  }
  if (body.image_url !== undefined) {
    patch.image_url = body.image_url ? String(body.image_url).trim() : null;
  }
  if (body.is_available !== undefined) {
    patch.is_available = Boolean(body.is_available);
  }
  if (body.stock !== undefined) patch.stock = parseStock(body.stock);
  if (body.featured !== undefined) patch.featured = Boolean(body.featured);

  return patch;
}

async function list(req, res) {
  const menus = await menuService.listMenus({
    availableOnly: String(req.query.available || "") === "1",
    category: req.query.category ? String(req.query.category).trim() : undefined,
  });

  return ok(res, menus);
}

async function detail(req, res) {
  const menu = await menuService.getMenuById(req.params.id);
  return ok(res, menu);
}

async function create(req, res) {
  const menu = await menuService.createMenu({
    name: requireText(req.body.name, "name"),
    description: req.body.description,
    price: parsePrice(req.body.price, "price"),
    category: req.body.category,
    imageUrl: req.body.image_url,
    stock: parseStock(req.body.stock ?? 0),
    featured: Boolean(req.body.featured),
    ingredients: parseIngredients(req.body.ingredients),
  });

  return ok(res, menu, "Menu berhasil dibuat", 201);
}

async function update(req, res) {
  const patch = parseMenuPatch(req.body);
  const ingredients =
    req.body.ingredients !== undefined
      ? parseIngredients(req.body.ingredients)
      : undefined;

  if (!Object.keys(patch).length && !ingredients) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  const menu = await menuService.updateMenu(req.params.id, patch, ingredients);

  return ok(res, menu, "Menu berhasil diperbarui");
}

async function remove(req, res) {
  const menu = await menuService.deleteMenu(req.params.id);
  return ok(res, menu, "Menu berhasil dihapus");
}

module.exports = { list, detail, create, update, remove };
