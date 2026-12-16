const db = require("../config/firebase");

const FINANCE_PATH = "financeEntries";
const ORDERS_PATH = "orders";
const TIME_ZONE = "Asia/Jakarta";

function nowIso() {
  return new Date().toISOString();
}

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round2(value) {
  return Math.round(toNumber(value) * 100) / 100;
}

// Tanggal mengikuti zona waktu Indonesia agar pemasukan/pengeluaran
// tidak bergeser hari karena UTC.
function dateKey(value) {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

async function recordExpense({
  amount,
  category,
  description,
  refType,
  refId,
  meta,
}) {
  const value = round2(amount);

  if (value <= 0) return null;

  const ref = db.ref(FINANCE_PATH).push();

  const payload = {
    type: "expense",
    amount: value,
    category: category || "Bahan Baku",
    description: description || "Pembelian stok",
    ref_type: refType || null,
    ref_id: refId || null,
    meta: meta || null,
    created_at: nowIso(),
  };

  await ref.set(payload);

  return { id: ref.key, ...payload };
}

async function listEntries({ limit = 100 } = {}) {
  const snapshot = await db.ref(FINANCE_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, raw]) => ({ id, ...raw }))
    .sort((a, b) =>
      String(b.created_at || "").localeCompare(String(a.created_at || ""))
    )
    .slice(0, limit);
}

// Ringkasan harian: pemasukan dari pesanan (selain dibatalkan)
// dikurangi pengeluaran pembelian stok bahan baku.
async function getDailySummary({ days = 30 } = {}) {
  const range = Math.min(Math.max(Math.round(toNumber(days, 30)), 1), 365);

  const [ordersSnapshot, financeSnapshot] = await Promise.all([
    db.ref(ORDERS_PATH).once("value"),
    db.ref(FINANCE_PATH).once("value"),
  ]);

  const buckets = new Map();

  const bucket = (key) => {
    if (!key) return null;
    if (!buckets.has(key)) {
      buckets.set(key, { date: key, income: 0, expense: 0, orders: 0 });
    }
    return buckets.get(key);
  };

  for (const order of Object.values(ordersSnapshot.val() || {})) {
    if (String(order.status || "").toLowerCase() === "cancelled") continue;

    const row = bucket(dateKey(order.created_at));
    if (!row) continue;

    row.income += toNumber(order.total, 0);
    row.orders += 1;
  }

  const entries = Object.entries(financeSnapshot.val() || {}).map(
    ([id, raw]) => ({ id, ...raw })
  );

  for (const entry of entries) {
    if (entry.type !== "expense") continue;

    const row = bucket(dateKey(entry.created_at));
    if (!row) continue;

    row.expense += toNumber(entry.amount, 0);
  }

  const cutoff = Date.now() - range * 24 * 60 * 60 * 1000;

  const rows = [...buckets.values()]
    .filter((row) => {
      const time = new Date(`${row.date}T23:59:59+07:00`).getTime();
      return Number.isFinite(time) && time >= cutoff;
    })
    .map((row) => ({
      ...row,
      income: round2(row.income),
      expense: round2(row.expense),
      net: round2(row.income - row.expense),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const totals = rows.reduce(
    (acc, row) => ({
      income: acc.income + row.income,
      expense: acc.expense + row.expense,
      net: acc.net + row.net,
      orders: acc.orders + row.orders,
    }),
    { income: 0, expense: 0, net: 0, orders: 0 }
  );

  return {
    days: range,
    timezone: TIME_ZONE,
    totals: {
      income: round2(totals.income),
      expense: round2(totals.expense),
      net: round2(totals.net),
      orders: totals.orders,
    },
    rows,
    recent_expenses: entries
      .filter((entry) => entry.type === "expense")
      .sort((a, b) =>
        String(b.created_at || "").localeCompare(String(a.created_at || ""))
      )
      .slice(0, 15),
  };
}

module.exports = {
  recordExpense,
  listEntries,
  getDailySummary,
};
