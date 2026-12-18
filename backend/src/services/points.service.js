const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const { findRawById } = require("./member.service");
const { getTierSnapshot } = require("./tier.service");

const MEMBERS_PATH = "members";
const TRANSACTIONS_PATH = "pointTransactions";
const ELIGIBLE_CATEGORIES = new Set([
  "makanan",
  "minuman",
  "snack",
  "dessert",
]);

function readPositiveNumber(name, fallback) {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function nowIso() {
  return new Date().toISOString();
}

const POINTS_CHEAP = Math.round(
  readPositiveNumber("POINTS_CHEAP", 10)
);
const POINTS_MIDDLE = Math.round(
  readPositiveNumber("POINTS_MIDDLE", 15)
);
const POINTS_EXPENSIVE = Math.round(
  readPositiveNumber("POINTS_EXPENSIVE", 20)
);
const CHEAP_MAX_PRICE = readPositiveNumber(
  "POINTS_CHEAP_MAX_PRICE",
  25000
);
const MIDDLE_MAX_PRICE = Math.max(
  CHEAP_MAX_PRICE,
  readPositiveNumber("POINTS_MIDDLE_MAX_PRICE", 30000)
);

function normalizeCategory(value) {
  return String(value || "").trim().toLowerCase();
}

function isPointEligibleCategory(category) {
  return ELIGIBLE_CATEGORIES.has(normalizeCategory(category));
}

function resolvePointTier(price) {
  const safePrice = Math.max(0, Number(price) || 0);

  if (safePrice <= CHEAP_MAX_PRICE) {
    return { tier: "cheap", points: POINTS_CHEAP };
  }

  if (safePrice <= MIDDLE_MAX_PRICE) {
    return { tier: "middle", points: POINTS_MIDDLE };
  }

  return { tier: "expensive", points: POINTS_EXPENSIVE };
}

function calculateItemPoints({ price, category } = {}) {
  if (!isPointEligibleCategory(category)) return 0;

  return resolvePointTier(price).points;
}

function menuIdentity(item = {}) {
  const menuId = String(item.menu_id || "").trim();
  if (menuId) return `id:${menuId}`;

  const menuName = String(item.menu_name || "").trim().toLowerCase();
  return menuName ? `name:${menuName}` : null;
}

function calculateOrderPoints(items = []) {
  const rows = Array.isArray(items) ? items : [];
  const breakdown = [];
  const seenMenus = new Set();
  let points = 0;

  for (const item of rows) {
    const identity = menuIdentity(item);
    if (identity) {
      if (seenMenus.has(identity)) continue;
      seenMenus.add(identity);
    }

    const itemPoints = calculateItemPoints(item);
    if (itemPoints <= 0) continue;

    const tier = resolvePointTier(item.price);
    const quantity = Math.floor(Number(item.qty) || 0);

    points += itemPoints;
    breakdown.push({
      menu_id: item.menu_id ? String(item.menu_id) : null,
      menu_name: item.menu_name ? String(item.menu_name) : null,
      category: normalizeCategory(item.category),
      price: Math.max(0, Number(item.price) || 0),
      qty: quantity,
      price_tier: tier.tier,
      points_per_item: tier.points,
      points: itemPoints,
    });
  }

  return { points, breakdown };
}

function getPointRules() {
  return {
    eligible_categories: [...ELIGIBLE_CATEGORIES],
    tiers: [
      {
        tier: "cheap",
        label: "Murah",
        max_price: CHEAP_MAX_PRICE,
        points: POINTS_CHEAP,
      },
      {
        tier: "middle",
        label: "Middle",
        min_price: CHEAP_MAX_PRICE,
        max_price: MIDDLE_MAX_PRICE,
        points: POINTS_MIDDLE,
      },
      {
        tier: "expensive",
        label: "Mahal",
        min_price: MIDDLE_MAX_PRICE,
        points: POINTS_EXPENSIVE,
      },
    ],
  };
}

function transactionIdFor(orderId, action) {
  return `order-${orderId}-${action}`;
}

async function getExistingTransactionSnapshot(memberId, transactionId) {
  const snapshot = await db
    .ref(`${TRANSACTIONS_PATH}/${transactionId}`)
    .once("value");

  if (!snapshot.exists()) return null;

  const member = (await findRawById(memberId)) || {};
  const tier = await getTierSnapshot(member.lifetime_points);

  return {
    transaction: snapshot.val(),
    member,
    tier,
  };
}

async function awardOrderPoints({
  memberId,
  orderId,
  items,
  createdAt = nowIso(),
}) {
  const { points, breakdown } = calculateOrderPoints(items);
  if (points <= 0) return { points: 0 };

  const transactionId = transactionIdFor(orderId, "earn");
  const existing = await getExistingTransactionSnapshot(
    memberId,
    transactionId
  );

  if (existing) {
    return {
      points: Number(existing.transaction.points) || points,
      points_balance: Number(existing.member.points_balance) || 0,
      lifetime_points: Number(existing.member.lifetime_points) || 0,
      ...existing.tier,
      transaction_id: transactionId,
      already_awarded: true,
    };
  }

  const memberRef = db.ref(`${MEMBERS_PATH}/${memberId}`);
  const pointsTx = await memberRef.transaction((current) => {
    if (!current) return null;

    current.points_balance =
      (Number(current.points_balance) || 0) + points;
    current.lifetime_points =
      (Number(current.lifetime_points) || 0) + points;
    current.updated_at = createdAt;

    return current;
  });

  const updatedMember = pointsTx.snapshot.val();

  if (!pointsTx.committed || !updatedMember) {
    throw new AppError("Member tidak ditemukan", 404);
  }

  const tier = await getTierSnapshot(updatedMember.lifetime_points);
  const updates = {
    [`${TRANSACTIONS_PATH}/${transactionId}`]: {
      member_id: String(memberId),
      type: "earn",
      points,
      balance_after: Number(updatedMember.points_balance) || 0,
      source: "order",
      reference_type: "order",
      reference_id: String(orderId),
      description: `Poin pembelian pesanan ${orderId}`,
      items: breakdown,
      created_at: createdAt,
    },
  };

  if (tier.tier !== updatedMember.tier) {
    updates[`${MEMBERS_PATH}/${memberId}/tier`] = tier.tier;
  }

  try {
    await db.ref().update(updates);
  } catch (error) {
    await memberRef
      .transaction((current) => {
        if (!current) return null;

        current.points_balance =
          (Number(current.points_balance) || 0) - points;
        current.lifetime_points = Math.max(
          0,
          (Number(current.lifetime_points) || 0) - points
        );
        return current;
      })
      .catch(() => {});

    throw error;
  }

  return {
    points,
    points_balance: Number(updatedMember.points_balance) || 0,
    lifetime_points: Number(updatedMember.lifetime_points) || 0,
    ...tier,
    transaction_id: transactionId,
  };
}

async function reverseOrderPoints({
  memberId,
  orderId,
  points,
  reason = "Pesanan dibatalkan",
}) {
  const amount = Math.floor(Number(points) || 0);
  if (amount <= 0) return { reversed_points: 0 };

  const transactionId = transactionIdFor(orderId, "reverse");
  const existing = await getExistingTransactionSnapshot(
    memberId,
    transactionId
  );

  if (existing) {
    return {
      reversed_points: amount,
      points_balance: Number(existing.member.points_balance) || 0,
      lifetime_points: Number(existing.member.lifetime_points) || 0,
      ...existing.tier,
      reversed_at: existing.transaction.created_at || nowIso(),
      transaction_id: transactionId,
      already_reversed: true,
    };
  }

  const reversedAt = nowIso();
  const memberRef = db.ref(`${MEMBERS_PATH}/${memberId}`);
  const pointsTx = await memberRef.transaction((current) => {
    if (!current) return null;

    current.points_balance =
      (Number(current.points_balance) || 0) - amount;
    current.lifetime_points = Math.max(
      0,
      (Number(current.lifetime_points) || 0) - amount
    );
    current.updated_at = reversedAt;

    return current;
  });

  const updatedMember = pointsTx.snapshot.val();

  if (!pointsTx.committed || !updatedMember) {
    throw new AppError("Member tidak ditemukan", 404);
  }

  const tier = await getTierSnapshot(updatedMember.lifetime_points);
  const updates = {
    [`${TRANSACTIONS_PATH}/${transactionId}`]: {
      member_id: String(memberId),
      type: "reversal",
      points: -amount,
      balance_after: Number(updatedMember.points_balance) || 0,
      source: "order_cancel",
      reference_type: "order",
      reference_id: String(orderId),
      description: `${reason} (${orderId})`,
      created_at: reversedAt,
    },
  };

  if (tier.tier !== updatedMember.tier) {
    updates[`${MEMBERS_PATH}/${memberId}/tier`] = tier.tier;
  }

  try {
    await db.ref().update(updates);
  } catch (error) {
    await memberRef
      .transaction((current) => {
        if (!current) return null;

        current.points_balance =
          (Number(current.points_balance) || 0) + amount;
        current.lifetime_points =
          (Number(current.lifetime_points) || 0) + amount;
        return current;
      })
      .catch(() => {});

    throw error;
  }

  return {
    reversed_points: amount,
    points_balance: Number(updatedMember.points_balance) || 0,
    lifetime_points: Number(updatedMember.lifetime_points) || 0,
    ...tier,
    reversed_at: reversedAt,
    transaction_id: transactionId,
  };
}

async function listPointHistory(memberId, { limit = 20, offset = 0 } = {}) {
  const safeLimit = Math.max(1, Number(limit) || 20);
  const safeOffset = Math.max(0, Number(offset) || 0);

  const snapshot = await db.ref(TRANSACTIONS_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .filter(([, item]) => String(item.member_id) === String(memberId))
    .sort((a, b) => {
      const dateDiff =
        new Date(b[1].created_at || 0).getTime() -
        new Date(a[1].created_at || 0).getTime();
      return dateDiff !== 0 ? dateDiff : String(b[0]).localeCompare(String(a[0]));
    })
    .slice(safeOffset, safeOffset + safeLimit)
    .map(([id, item]) => ({
      id,
      type: item.type || "earn",
      points: Number(item.points) || 0,
      balance_after: Number(item.balance_after) || 0,
      source: item.source || null,
      reference_type: item.reference_type || null,
      reference_id: item.reference_id || null,
      description: item.description || null,
      created_at: item.created_at || null,
    }));
}

module.exports = {
  calculateItemPoints,
  calculateOrderPoints,
  getPointRules,
  awardOrderPoints,
  reverseOrderPoints,
  listPointHistory,
};
