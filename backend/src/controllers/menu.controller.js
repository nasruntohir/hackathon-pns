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

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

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
  });

  return ok(res, menu, "Menu berhasil dibuat", 201);
}

async function update(req, res) {
  const menu = await menuService.updateMenu(
    req.params.id,
    parseMenuPatch(req.body)
  );

  return ok(res, menu, "Menu berhasil diperbarui");
}

async function remove(req, res) {
  const menu = await menuService.deactivateMenu(req.params.id);
  return ok(res, menu, "Menu berhasil dinonaktifkan");
}

module.exports = { list, detail, create, update, remove };
