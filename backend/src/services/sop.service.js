const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const SOP_PATH = "sops";

function nowIso() {
  return new Date().toISOString();
}

function entriesToArray(value) {
  return Object.entries(value || {}).map(([id, item]) => ({ id, ...item }));
}

async function ensureDefaultSops() {
  const snapshot = await db.ref(SOP_PATH).once("value");

  if (snapshot.exists()) return;

  const timestamp = nowIso();
  const defaults = {
    "sop-kehadiran": {
      title: "Prosedur Kehadiran Karyawan",
      category: "Shift pagi",
      content: "Lakukan absensi pada awal shift menggunakan foto selfie dan lokasi GPS.",
      last_updated: "2026-12-10",
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
    "sop-pengolah-stok": {
      title: "Prosedur Pengelolahan Stok",
      category: "Shift siang",
      content: "Periksa stok masuk dan stok keluar, lalu pastikan jumlah fisik sesuai dengan sistem.",
      last_updated: "2025-01-11",
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
    "sop-transaksi-kasir": {
      title: "Prosedur Transaksi Kasir",
      category: "Shift malam",
      content: "Pastikan transaksi dicatat lengkap, pembayaran diverifikasi, dan struk diberikan kepada pelanggan.",
      last_updated: "2025-05-09",
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
    "sop-laporan-keuangan": {
      title: "Prosedur Laporan Keuangan",
      category: "Shift pagi",
      content: "Rekap transaksi harian dan cocokkan kas aktual sebelum menutup shift.",
      last_updated: null,
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
    "sop-penggunaan-sistem": {
      title: "Prosedur Penggunaan Sistem",
      category: "Shift malam",
      content: "Gunakan akun pribadi, jangan membagikan password, dan logout setelah selesai bekerja.",
      last_updated: "2026-12-10",
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
  };

  await db.ref(SOP_PATH).set(defaults);
}

async function listSops() {
  await ensureDefaultSops();
  const snapshot = await db.ref(SOP_PATH).once("value");

  return entriesToArray(snapshot.val())
    .filter((item) => item.is_active !== false)
    .sort((a, b) => String(a.title).localeCompare(String(b.title)));
}

async function createSop({ title, category, content, lastUpdated }) {
  const ref = db.ref(SOP_PATH).push();
  const timestamp = nowIso();

  const payload = {
    title,
    category,
    content: content || "",
    last_updated: lastUpdated || null,
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);
  return { id: ref.key, ...payload };
}

async function updateSop(id, patch) {
  const ref = db.ref(`${SOP_PATH}/${id}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("SOP tidak ditemukan", 404, "SOP_NOT_FOUND");
  }

  const payload = { ...patch, updated_at: nowIso() };
  await ref.update(payload);
  return { id, ...snapshot.val(), ...payload };
}

async function deactivateSop(id) {
  return updateSop(id, { is_active: false });
}

module.exports = {
  listSops,
  createSop,
  updateSop,
  deactivateSop,
};
