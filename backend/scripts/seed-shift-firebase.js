require("dotenv").config();

const db = require("../src/config/firebase");

const templates = {
  pagi: { name: "Pagi", start_time: "08:00", end_time: "16:00" },
  siang: { name: "Siang", start_time: "14:00", end_time: "22:00" },
  malam: { name: "Malam", start_time: "22:00", end_time: "06:00" },
};

const employees = {
  "emp-1": { name: "Budi Santoso", position: "Barista", phone: "081200000001" },
  "emp-2": { name: "Sari Dewi", position: "Kasir", phone: "081200000002" },
};

async function seed() {
  const timestamp = new Date().toISOString();

  for (const [id, template] of Object.entries(templates)) {
    const ref = db.ref(`shiftTemplates/${id}`);
    const snapshot = await ref.once("value");

    if (snapshot.exists()) {
      console.log(`Template ${id} sudah ada, dilewati`);
      continue;
    }

    await ref.set({
      ...template,
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    });

    console.log(`Template ${id} dibuat`);
  }

  for (const [id, employee] of Object.entries(employees)) {
    const ref = db.ref(`employees/${id}`);
    const snapshot = await ref.once("value");

    if (snapshot.exists()) {
      console.log(`Karyawan ${id} sudah ada, dilewati`);
      continue;
    }

    await ref.set({
      ...employee,
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    });

    console.log(`Karyawan ${id} dibuat`);
  }

  console.log("Seed shift selesai.");
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed gagal:", error.message);
    process.exit(1);
  });
