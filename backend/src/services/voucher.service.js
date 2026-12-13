const crypto = require("crypto");
const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const { getTiers } = require("./tier.service");
const { findById } = require("./member.service");

const VOUCHERS_PATH = "vouchers";
const MEMBER_VOUCHERS_PATH = "memberVouchers";
const TRANSACTIONS_PATH = "pointTransactions";

function generateVoucherCode() {
  return `BRN-VCH-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

function nowIso() {
  return new Date().toISOString();
}

async function listCatalog(memberId) {
  const member = await findById(memberId);
  if (!member) throw new AppError("Member tidak ditemukan", 404);

  const tiers = await getTiers();
  const tierMin = new Map(tiers.map((tier) => [tier.name, tier.min_points]));

  const snapshot = await db.ref(VOUCHERS_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .filter(([, voucher]) => voucher.is_active !== false)
    .sort((a, b) => (Number(a[1].points_cost) || 0) - (Number(b[1].points_cost) || 0))
    .map(([id, voucher]) => {
      const minPoints = tierMin.get(voucher.min_tier) ?? 0;
      const tierEligible = Number(member.lifetime_points) >= minPoints;
      const pointsEnough =
        Number(member.points_balance) >= Number(voucher.points_cost);

      return {
        id,
        name: voucher.name,
        description: voucher.description || null,
        type: voucher.type,
        value: voucher.value,
        points_cost: Number(voucher.points_cost) || 0,
        min_tier: voucher.min_tier || "Bronze",
        validity_days: Number(voucher.validity_days) || 0,
        tier_eligible: tierEligible,
        points_enough: pointsEnough,
        can_redeem: tierEligible && pointsEnough,
      };
    });
}

async function listMyVouchers(memberId) {
  const [memberVoucherSnapshot, voucherSnapshot] = await Promise.all([
    db.ref(MEMBER_VOUCHERS_PATH).once("value"),
    db.ref(VOUCHERS_PATH).once("value"),
  ]);

  const memberVouchers = memberVoucherSnapshot.val() || {};
  const vouchers = voucherSnapshot.val() || {};
  const now = Date.now();

  return Object.entries(memberVouchers)
    .filter(([, item]) => String(item.member_id) === String(memberId))
    .sort((a, b) => {
      const dateDiff =
        new Date(b[1].redeemed_at || 0).getTime() -
        new Date(a[1].redeemed_at || 0).getTime();
      return dateDiff !== 0 ? dateDiff : String(b[0]).localeCompare(String(a[0]));
    })
    .map(([id, item]) => {
      const voucher = vouchers[item.voucher_id] || {};
      const isExpired =
        item.status === "active" &&
        item.expires_at &&
        new Date(item.expires_at).getTime() < now;

      return {
        id,
        code: item.code,
        status: isExpired ? "expired" : item.status,
        redeemed_at: item.redeemed_at || null,
        expires_at: item.expires_at || null,
        used_at: item.used_at || null,
        name: voucher.name || null,
        description: voucher.description || null,
        type: voucher.type || null,
        value: voucher.value ?? null,
      };
    });
}

async function redeemVoucher({ memberId, voucherId }) {
  const member = await findById(memberId);
  if (!member) throw new AppError("Member tidak ditemukan", 404);

  const voucherSnapshot = await db
    .ref(`${VOUCHERS_PATH}/${voucherId}`)
    .once("value");

  const voucher = voucherSnapshot.val();
  if (!voucher || voucher.is_active === false) {
    throw new AppError("Voucher tidak ditemukan atau tidak aktif", 404);
  }

  const tiers = await getTiers();
  const minTier = tiers.find((tier) => tier.name === voucher.min_tier);

  if (minTier && Number(member.lifetime_points) < minTier.min_points) {
    throw new AppError(
      `Voucher ini minimal tier ${voucher.min_tier}`,
      403,
      "TIER_NOT_ELIGIBLE"
    );
  }

  if (Number(member.points_balance) < Number(voucher.points_cost)) {
    throw new AppError("Poin tidak cukup", 400, "INSUFFICIENT_POINTS");
  }

  const memberRef = db.ref(`members/${memberId}`);

  const pointsTx = await memberRef.transaction((current) => {
    if (!current) return null;

    const balance = Number(current.points_balance) || 0;
    if (balance < Number(voucher.points_cost)) return undefined;

    current.points_balance = balance - Number(voucher.points_cost);
    current.updated_at = nowIso();

    return current;
  });

  if (!pointsTx.committed) {
    throw new AppError("Poin tidak cukup", 400, "INSUFFICIENT_POINTS");
  }

  const updatedMember = pointsTx.snapshot.val();

  if (!updatedMember) {
    throw new AppError("Member tidak ditemukan", 404);
  }
  const code = generateVoucherCode();
  const redeemedAt = nowIso();
  const expiresAt = new Date(
    Date.now() + Number(voucher.validity_days) * 24 * 60 * 60 * 1000
  ).toISOString();

  const memberVoucherRef = db.ref(MEMBER_VOUCHERS_PATH).push();
  const transactionRef = db.ref(TRANSACTIONS_PATH).push();

  await db.ref().update({
    [`${MEMBER_VOUCHERS_PATH}/${memberVoucherRef.key}`]: {
      member_id: String(memberId),
      voucher_id: String(voucherId),
      code,
      status: "active",
      redeemed_at: redeemedAt,
      expires_at: expiresAt,
      used_at: null,
    },
    [`${TRANSACTIONS_PATH}/${transactionRef.key}`]: {
      member_id: String(memberId),
      type: "redeem",
      points: -Number(voucher.points_cost),
      balance_after: Number(updatedMember.points_balance) || 0,
      source: "voucher_redeem",
      reference_type: "member_voucher",
      reference_id: memberVoucherRef.key,
      description: `Tukar ${voucher.name}`,
      created_at: redeemedAt,
    },
  });

  return {
    member_voucher_id: memberVoucherRef.key,
    code,
    name: voucher.name,
    points_cost: Number(voucher.points_cost) || 0,
    points_balance: Number(updatedMember.points_balance) || 0,
    status: "active",
    expires_at: expiresAt,
  };
}

module.exports = { listCatalog, listMyVouchers, redeemVoucher };
