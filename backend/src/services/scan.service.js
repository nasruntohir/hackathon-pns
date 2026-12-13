const crypto = require("crypto");
const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const QR_PATH = "qrCodes";
const SESSIONS_PATH = "scanSessions";
const CLAIM_INDEX = "claimCodes";

const CLAIM_CODE_TTL_MINUTES = Number(
  process.env.CLAIM_CODE_TTL_MINUTES || 15
);

function nowIso() {
  return new Date().toISOString();
}

function isActiveQr(qr) {
  return qr.is_active !== false && Number(qr.is_active) !== 0;
}

function generateClaimCode() {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

async function getOrCreateScanSession({ memberId, token }) {
  const qrSnapshot = await db.ref(`${QR_PATH}/${token}`).once("value");
  const qr = qrSnapshot.val();

  if (!qr || !isActiveQr(qr)) {
    throw new AppError("QR tidak ditemukan atau tidak aktif", 404);
  }

  const sessionSnapshot = await db.ref(SESSIONS_PATH).once("value");
  const sessions = sessionSnapshot.val() || {};
  const now = Date.now();

  for (const [id, session] of Object.entries(sessions)) {
    if (String(session.member_id) !== String(memberId)) continue;
    if (String(session.qr_token) !== String(token)) continue;
    if (session.claimed_at) continue;
    if (new Date(session.expires_at).getTime() <= now) continue;

    return {
      scan_session_id: id,
      table_number: qr.table_number,
      branch: qr.branch,
      claim_code: session.claim_code,
      expires_at: session.expires_at,
    };
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const claimCode = generateClaimCode();

    const codeSnapshot = await db
      .ref(`${CLAIM_INDEX}/${claimCode}`)
      .once("value");

    if (codeSnapshot.exists()) continue;

    const sessionRef = db.ref(SESSIONS_PATH).push();
    const expiresAt = new Date(
      now + CLAIM_CODE_TTL_MINUTES * 60 * 1000
    ).toISOString();

    const payload = {
      qr_token: token,
      table_number: qr.table_number,
      branch: qr.branch,
      member_id: String(memberId),
      claim_code: claimCode,
      expires_at: expiresAt,
      claimed_at: null,
      created_at: nowIso(),
    };

    await db.ref().update({
      [`${SESSIONS_PATH}/${sessionRef.key}`]: payload,
      [`${CLAIM_INDEX}/${claimCode}`]: sessionRef.key,
    });

    return {
      scan_session_id: sessionRef.key,
      table_number: qr.table_number,
      branch: qr.branch,
      claim_code: claimCode,
      expires_at: expiresAt,
    };
  }

  throw new AppError("Gagal membuat kode klaim, coba lagi", 500);
}

module.exports = { getOrCreateScanSession };
