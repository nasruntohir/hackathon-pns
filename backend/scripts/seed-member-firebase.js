require("dotenv").config();

const db = require("../src/config/firebase");

const tiers = {
  bronze: {
    name: "Bronze",
    min_points: 0,
    benefits: [
      "Akses program membership",
      "Pengumpulan poin transaksi",
      "Promo khusus member",
    ],
    sort_order: 1,
  },
  silver: {
    name: "Silver",
    min_points: 1000,
    benefits: [
      "Semua benefit Bronze",
      "Promo eksklusif bulanan",
      "Bonus poin program tertentu",
    ],
    sort_order: 2,
  },
  gold: {
    name: "Gold",
    min_points: 2500,
    benefits: [
      "Semua benefit Silver",
      "Bonus poin transaksi",
      "Akses reward eksklusif",
      "Prioritas promo member",
    ],
    sort_order: 3,
  },
  platinum: {
    name: "Platinum",
    min_points: 3000,
    benefits: [
      "Semua benefit Gold",
      "Undangan program VIP",
      "Reward spesial Platinum",
      "Benefit prioritas tertinggi",
    ],
    sort_order: 4,
  },
};

const vouchers = {
  "voucher-diskon-10": {
    name: "Voucher Diskon 10%",
    description: "Potongan 10% untuk pembelian menu pilihan.",
    type: "percent",
    value: 10,
    points_cost: 300,
    min_tier: "Bronze",
    validity_days: 30,
    is_active: true,
  },
  "voucher-rp25k": {
    name: "Voucher Rp25.000",
    description: "Potongan langsung sebesar Rp25.000.",
    type: "fixed",
    value: 25000,
    points_cost: 500,
    min_tier: "Bronze",
    validity_days: 30,
    is_active: true,
  },
  "voucher-free-drink": {
    name: "Free Signature Drink",
    description: "Satu minuman signature gratis dari BIRONA.",
    type: "free_item",
    value: 0,
    points_cost: 750,
    min_tier: "Bronze",
    validity_days: 30,
    is_active: true,
  },
  "voucher-exclusive-gift": {
    name: "Exclusive Member Gift",
    description: "Hadiah eksklusif khusus member setia.",
    type: "exclusive",
    value: 0,
    points_cost: 1000,
    min_tier: "Bronze",
    validity_days: 30,
    is_active: true,
  },
  "voucher-diskon-20": {
    name: "Voucher Diskon 20%",
    description: "Diskon spesial untuk transaksi berikutnya.",
    type: "percent",
    value: 20,
    points_cost: 1500,
    min_tier: "Bronze",
    validity_days: 30,
    is_active: true,
  },
  "voucher-premium-dining": {
    name: "Premium Dining Experience",
    description:
      "Pengalaman makan spesial dengan benefit eksklusif.",
    type: "exclusive",
    value: 0,
    points_cost: 2500,
    min_tier: "Bronze",
    validity_days: 30,
    is_active: true,
  },
};

(async () => {
  const snapshot = await db.ref().once("value");
  const existing = snapshot.val() || {};
  const updates = {};

  let created = 0;
  let skipped = 0;

  for (const [id, data] of Object.entries(tiers)) {
    if (existing.tiers && existing.tiers[id]) {
      skipped += 1;
      continue;
    }
    updates[`tiers/${id}`] = data;
    created += 1;
  }

  for (const [id, data] of Object.entries(vouchers)) {
    if (existing.vouchers && existing.vouchers[id]) {
      skipped += 1;
      continue;
    }
    updates[`vouchers/${id}`] = data;
    created += 1;
  }

  if (Object.keys(updates).length) {
    await db.ref().update(updates);
  }

  console.log(
    `Seed member selesai: ${created} dibuat, ${skipped} dilewati (sudah ada).`
  );

  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
