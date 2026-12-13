const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const MENUS_PATH = "menus";

function nowIso() {
  return new Date().toISOString();
}

async function listMenus({ availableOnly, category }) {
  const snapshot = await db.ref(MENUS_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, item]) => ({ id, ...item }))
    .filter((menu) => !availableOnly || menu.is_available !== false)
    .filter(
      (menu) =>
        !category ||
        String(menu.category || "").toLowerCase() === category.toLowerCase()
    )
    .sort(
      (a, b) =>
        String(a.category || "").localeCompare(String(b.category || "")) ||
        String(a.name).localeCompare(String(b.name))
    );
}

async function getMenuById(menuId) {
  const snapshot = await db.ref(`${MENUS_PATH}/${menuId}`).once("value");

  if (!snapshot.exists()) {
    throw new AppError("Menu tidak ditemukan", 404, "MENU_NOT_FOUND");
  }

  return { id: menuId, ...snapshot.val() };
}

async function createMenu({ name, description, price, category, imageUrl }) {
  const ref = db.ref(MENUS_PATH).push();
  const timestamp = nowIso();

  const payload = {
    name,
    description: description || null,
    price,
    category: category || null,
    image_url: imageUrl || null,
    is_available: true,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  return { id: ref.key, ...payload };
}

async function updateMenu(menuId, patch) {
  const ref = db.ref(`${MENUS_PATH}/${menuId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Menu tidak ditemukan", 404, "MENU_NOT_FOUND");
  }

  const payload = { ...patch, updated_at: nowIso() };
  await ref.update(payload);

  return { id: menuId, ...snapshot.val(), ...payload };
}

async function deactivateMenu(menuId) {
  const ref = db.ref(`${MENUS_PATH}/${menuId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Menu tidak ditemukan", 404, "MENU_NOT_FOUND");
  }

  const payload = { is_available: false, updated_at: nowIso() };
  await ref.update(payload);

  return { id: menuId, ...snapshot.val(), ...payload };
}

module.exports = {
  listMenus,
  getMenuById,
  createMenu,
  updateMenu,
  deactivateMenu,
};
