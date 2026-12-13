require("dotenv").config();

const db = require("../src/config/firebase");

const menus = {
  "menu-es-kopi": {
    name: "Es Kopi Susu",
    description: "Kopi susu dingin dengan gula aren.",
    price: 22000,
    category: "Minuman",
  },
  "menu-cappuccino": {
    name: "Cappuccino",
    description: "Espresso dengan steamed milk dan foam.",
    price: 28000,
    category: "Minuman",
  },
  "menu-matcha": {
    name: "Matcha Latte",
    description: "Matcha premium dengan susu segar.",
    price: 30000,
    category: "Minuman",
  },
  "menu-croissant": {
    name: "Butter Croissant",
    description: "Croissant butter panggang renyah.",
    price: 25000,
    category: "Makanan",
  },
  "menu-nasgor": {
    name: "Nasi Goreng Birona",
    description: "Nasi goreng spesial dengan telur dan ayam.",
    price: 35000,
    category: "Makanan",
  },
};

async function seed() {
  const timestamp = new Date().toISOString();

  for (const [id, menu] of Object.entries(menus)) {
    const ref = db.ref(`menus/${id}`);
    const snapshot = await ref.once("value");

    if (snapshot.exists()) {
      console.log(`Menu ${id} sudah ada, dilewati`);
      continue;
    }

    await ref.set({
      ...menu,
      image_url: null,
      is_available: true,
      created_at: timestamp,
      updated_at: timestamp,
    });

    console.log(`Menu ${id} dibuat`);
  }

  console.log("Seed menu selesai.");
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed gagal:", error.message);
    process.exit(1);
  });
