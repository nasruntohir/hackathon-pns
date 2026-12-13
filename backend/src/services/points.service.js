const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const { findRawById } = require("./member.service");
const { getTierSnapshot } = require("./tier.service");

const SESSIONS_PATH = "scanSessions";
const CLAIM_INDEX = "claimCodes";
const TRANSACTIONS_PATH = "pointTransactions";
const CLAIMS_PATH = "pointClaims";

const POINTS_PER_SCAN = Number(process.env.POINTS_PER_SCAN || 10);
const CLAIM_COOLDOWN_MINUTES = Number(process.env.CLAIM_COOLDOWN_MINUTES || 0);

function nowIso() {
  return new Date().toISOString();
}

async function findCooldownSession(memberId, qrToken) {
  if (CLAIM_COOLDOWN_MINUTES <= 0) return null;

  const snapshot = await db.ref(SESSIONS_PATH).once("value");
  const sessions = snapshot.val() || {};
  const cutoff = Date.now() - CLAIM_COOLDOWN_MINUTES * 60 * 1000;

  for (const [id, session] of Object.entries(sessions)) {
    if (String(session.member_id) !== String(memberId)) continue;
    if (String(session.qr_token) !== String(qrToken)) continue;
    if (!session.claimed_at) continue;
    if (new Date(session.claimed_at).getTime() >= cutoff) return id;
  }

  return null;
}

async function claimPoints({ memberId, claimCode, source = "web" }) {
  const normalizedCode = String(claimCode || "").trim().toUpperCase();

  if (!normalizedCode) {
    throw new AppError("Kode klaim wajib diisi", 400, "VALIDATION_ERROR");
  }

  const member = await findRawById(memberId);
  if (!member) throw new AppError("Member tidak ditemukan", 404);

  const codeSnapshot = await db
    .ref(`${CLAIM_INDEX}/${normalizedCode}`)
    .once("value");

  const sessionId = codeSnapshot.val();
  if (!sessionId) {
    throw new AppError("Kode klaim tidak ditemukan", 404, "CLAIM_NOT_FOUND");
  }

  const sessionRef = db.ref(`${SESSIONS_PATH}/${sessionId}`);
  const sessionSnapshot = await sessionRef.once("value");
  const session = sessionSnapshot.val();

  if (!session) {
    throw new AppError("Kode klaim tidak ditemukan", 404, "CLAIM_NOT_FOUND");
  }

  if (String(session.member_id) !== String(memberId)) {
    throw new AppError("Kode klaim bukan milik member ini", 403);
  }

  if (session.claimed_at) {
    throw new AppError(
      "Poin untuk sesi scan ini sudah diklaim",
      409,
      "ALREADY_CLAIMED"
    );
  }

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    throw new AppError("Kode klaim sudah kedaluwarsa", 410, "CLAIM_EXPIRED");
  }

  const cooldownSession = await findCooldownSession(
    memberId,
    session.qr_token
  );

  if (cooldownSession) {
    throw new AppError(
      `Tunggu ${CLAIM_COOLDOWN_MINUTES} menit sebelum klaim lagi di meja ini`,
      429,
      "CLAIM_COOLDOWN"
    );
  }

  const claimedAt = nowIso();

  const claimTx = await sessionRef
    .child("claimed_at")
    .transaction((current) => (current ? undefined : claimedAt));

  if (!claimTx.committed) {
    throw new AppError(
      "Poin untuk sesi scan ini sudah diklaim",
      409,
      "ALREADY_CLAIMED"
    );
  }

  const memberRef = db.ref(`members/${memberId}`);

  const pointsTx = await memberRef.transaction((current) => {
    if (!current) return null;

    const balance = Number(current.points_balance) || 0;
    const lifetime = Number(current.lifetime_points) || 0;

    current.points_balance = balance + POINTS_PER_SCAN;
    current.lifetime_points = lifetime + POINTS_PER_SCAN;
    current.updated_at = nowIso();

    return current;
  });

  const updatedMember = pointsTx.snapshot.val();

  if (!pointsTx.committed || !updatedMember) {
    await sessionRef.child("claimed_at").remove();
    throw new AppError("Member tidak ditemukan", 404);
  }
  const snapshot = await getTierSnapshot(updatedMember.lifetime_points);

  if (snapshot.tier !== updatedMember.tier) {
    await memberRef.update({ tier: snapshot.tier });
  }

  const transactionRef = db.ref(TRANSACTIONS_PATH).push();
  const claimRef = db.ref(CLAIMS_PATH).push();
  const description = `Scan QR meja ${
    session.table_number || "-"
  } (${session.branch || "BIRONA"})`;

  const historyPayload = {
    member_id: String(memberId),
    type: "earn",
    points: POINTS_PER_SCAN,
    balance_after: Number(updatedMember.points_balance) || 0,
    source,
    reference_type: "scan_session",
    reference_id: sessionId,
    description,
    created_at: claimedAt,
  };

  await db.ref().update({
    [`${TRANSACTIONS_PATH}/${transactionRef.key}`]: historyPayload,
    [`${CLAIMS_PATH}/${claimRef.key}`]: {
      member_id: String(memberId),
      scan_session_id: String(sessionId),
      points: POINTS_PER_SCAN,
      source,
      created_at: claimedAt,
    },
  });

  return {
    points_claimed: POINTS_PER_SCAN,
    points_balance: Number(updatedMember.points_balance) || 0,
    lifetime_points: Number(updatedMember.lifetime_points) || 0,
    ...snapshot,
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

module.exports = { claimPoints, listPointHistory };
