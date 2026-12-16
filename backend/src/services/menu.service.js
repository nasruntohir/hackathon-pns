const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const hppService = require("./hpp.service");

const MENUS_PATH = "menus";
const RECIPES_PATH = "hppRecipes";

function nowIso() {
  return new Date().toISOString();
}

async function readRecipeMap() {
  const snapshot = await db.ref(RECIPES_PATH).once("value");
  return snapshot.val() || {};
}

function withIngredients(menu, recipes) {
  const recipe = recipes[menu.id];

  return {
    ...menu,
    ingredients: Array.isArray(recipe?.ingredients) ? recipe.ingredients : [],
  };
}

async function listMenus({ availableOnly, category }) {
  const [snapshot, recipes] = await Promise.all([
    db.ref(MENUS_PATH).once("value"),
    readRecipeMap(),
  ]);
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, item]) => withIngredients({ id, ...item }, recipes))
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
  const [snapshot, recipes] = await Promise.all([
    db.ref(`${MENUS_PATH}/${menuId}`).once("value"),
    readRecipeMap(),
  ]);

  if (!snapshot.exists()) {
    throw new AppError("Menu tidak ditemukan", 404, "MENU_NOT_FOUND");
  }

  return withIngredients({ id: menuId, ...snapshot.val() }, recipes);
}

async function createMenu({
  name,
  description,
  price,
  category,
  imageUrl,
  stock,
  featured,
  ingredients,
}) {
  const ref = db.ref(MENUS_PATH).push();
  const timestamp = nowIso();

  const payload = {
    name,
    description: description || null,
    price,
    category: category || null,
    image_url: imageUrl || null,
    stock: Number(stock) || 0,
    featured: Boolean(featured),
    is_available: true,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  // Resep bahan baku disimpan bersama menu agar stok bahan bisa
  // otomatis berkurang saat menu ini dipesan.
  try {
    await hppService.saveRecipe({
      menuId: ref.key,
      menuName: name,
      category,
      price,
      ingredients,
    });
  } catch (error) {
    await ref.remove();
    throw error;
  }

  return getMenuById(ref.key);
}

async function updateMenu(menuId, patch, ingredients) {
  const ref = db.ref(`${MENUS_PATH}/${menuId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Menu tidak ditemukan", 404, "MENU_NOT_FOUND");
  }

  const current = snapshot.val();
  const payload = { ...patch, updated_at: nowIso() };
  await ref.update(payload);

  const merged = { ...current, ...payload };
  const recipeRef = db.ref(`${RECIPES_PATH}/${menuId}`);
  const recipeSnapshot = await recipeRef.once("value");
  const existingRecipe = recipeSnapshot.val();

  if (Array.isArray(ingredients) && ingredients.length) {
    await hppService.saveRecipe({
      menuId,
      menuName: merged.name,
      category: merged.category,
      price: merged.price,
      ingredients,
      operationalCost:
        existingRecipe?.operational_cost === undefined
          ? null
          : existingRecipe.operational_cost,
    });
  } else if (existingRecipe) {
    // Nama/harga menu berubah: resep ikut diperbarui agar HPP tetap akurat.
    try {
      await hppService.saveRecipe({
        menuId,
        menuName: merged.name,
        category: merged.category,
        price: merged.price,
        ingredients: existingRecipe.ingredients || [],
        operationalCost:
          existingRecipe.operational_cost === undefined
            ? null
            : existingRecipe.operational_cost,
      });
    } catch (error) {
      // Bahan lama mungkin sudah dihapus dari stok; jangan blokir edit menu.
      if (error.code !== "MATERIAL_NOT_FOUND") throw error;
    }
  }

  return getMenuById(menuId);
}

async function deleteMenu(menuId) {
  const ref = db.ref(`${MENUS_PATH}/${menuId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Menu tidak ditemukan", 404, "MENU_NOT_FOUND");
  }

  await ref.remove();

  const recipeRef = db.ref(`${RECIPES_PATH}/${menuId}`);
  const recipeSnapshot = await recipeRef.once("value");

  if (recipeSnapshot.exists()) {
    await recipeRef.remove();
  }

  return { id: menuId, ...snapshot.val() };
}

module.exports = {
  listMenus,
  getMenuById,
  createMenu,
  updateMenu,
  deleteMenu,
};
