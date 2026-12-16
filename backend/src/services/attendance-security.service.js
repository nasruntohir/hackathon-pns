const crypto = require("crypto");

const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const CHALLENGES_PATH = "attendanceChallenges";
const AUDIT_PATH = "attendanceAudit";

const LIVENESS_INSTRUCTIONS = [
  "Tatap kamera dan putar perangkat sedikit ke kiri lalu ke kanan.",
  "Tatap kamera, lalu dekatkan perangkat sedikit selama satu detik.",
  "Tatap kamera dan angkat perangkat sedikit, lalu kembalikan.",
  "Tatap kamera dan miringkan perangkat ke kanan lalu ke kiri.",
];

function nowIso() {
  return new Date().toISOString();
}

function ttlSeconds() {
  const raw = String(
    process.env.ATTENDANCE_LIVENESS_TTL_SECONDS || ""
  ).trim();
  const value = raw ? Number(raw) : 90;

  return Math.max(30, Number.isFinite(value) ? value : 90);
}

function expiresAtIso() {
  return new Date(Date.now() + ttlSeconds() * 1000).toISOString();
}

function randomToken() {
  return crypto.randomBytes(32).toString("base64url");
}

function pickLivenessInstruction() {
  return LIVENESS_INSTRUCTIONS[
    crypto.randomInt(0, LIVENESS_INSTRUCTIONS.length)
  ];
}

async function createAttendanceChallenge({
  employeeId,
  employeeName,
  action,
  shiftId,
  workDate,
  ip,
  userAgent,
}) {
  const nonce = randomToken();
  const createdAt = nowIso();
  const expiresAt = expiresAtIso();

  const payload = {
    nonce,
    employee_id: employeeId,
    employee_name: employeeName || null,
    action,
    shift_id: shiftId || null,
    work_date: workDate,
    liveness_instruction: pickLivenessInstruction(),
    created_at: createdAt,
    expires_at: expiresAt,
    used_at: null,
    ip: ip || null,
    user_agent: userAgent || null,
  };

  await db
    .ref(`${CHALLENGES_PATH}/${nonce}`)
    .set(payload);

  return payload;
}

async function consumeAttendanceChallenge({
  nonce,
  employeeId,
  action,
  ip,
  userAgent,
}) {
  const ref = db.ref(`${CHALLENGES_PATH}/${nonce}`);
  const snapshot = await ref.once("value");
  const challenge = snapshot.val();

  if (!challenge) {
    throw new AppError(
      "Nonce absensi tidak ditemukan atau sudah kedaluwarsa.",
      400,
      "NONCE_NOT_FOUND"
    );
  }

  if (challenge.employee_id !== employeeId) {
    throw new AppError(
      "Nonce absensi bukan milik akun ini.",
      403,
      "NONCE_OWNER_MISMATCH"
    );
  }

  if (challenge.action !== action) {
    throw new AppError(
      "Jenis absensi tidak cocok dengan nonce.",
      400,
      "NONCE_ACTION_MISMATCH"
    );
  }

  if (challenge.used_at) {
    // A submit may be retried after a temporary validation or network issue.
    // Daily check-in/check-out records are enforced atomically in attendance.service.
  }

  if (
    !challenge.expires_at ||
    Date.parse(challenge.expires_at) <= Date.now()
  ) {
    throw new AppError(
      "Nonce absensi sudah kedaluwarsa. Mulai ulang absensi.",
      410,
      "NONCE_EXPIRED"
    );
  }

  await ref.update({
    last_submit_at: nowIso(),
    used_ip: ip || null,
    used_user_agent: userAgent || null,
  });

  return challenge;
}

async function writeAudit({
  nonce,
  employeeId,
  employeeName,
  action,
  workDate,
  result,
  reasons,
  checks,
  shiftId,
  ip,
  userAgent,
}) {
  const key = nonce || randomToken();

  await db
    .ref(`${AUDIT_PATH}/${workDate}/${employeeId}/${key}`)
    .set({
      nonce: key,
      employee_id: employeeId,
      employee_name: employeeName || null,
      action,
      work_date: workDate,
      result,
      reasons: Array.isArray(reasons) ? reasons : [],
      checks: checks || {},
      shift_id: shiftId || null,
      ip: ip || null,
      user_agent: userAgent || null,
      created_at: nowIso(),
      review: null,
    });

  return key;
}

async function getAuditsForDate(workDate) {
  const snapshot = await db
    .ref(`${AUDIT_PATH}/${workDate}`)
    .once("value");

  return snapshot.val() || {};
}

async function getLatestAudit({
  workDate,
  employeeId,
  nonce,
}) {
  if (nonce) {
    const snapshot = await db
      .ref(`${AUDIT_PATH}/${workDate}/${employeeId}/${nonce}`)
      .once("value");

    return snapshot.exists()
      ? { nonce, ...snapshot.val() }
      : null;
  }

  const snapshot = await db
    .ref(`${AUDIT_PATH}/${workDate}/${employeeId}`)
    .once("value");

  const audits = snapshot.val() || {};

  return (
    Object.entries(audits)
      .map(([key, audit]) => ({ nonce: key, ...audit }))
      .sort((a, b) =>
        String(b.created_at || "").localeCompare(
          String(a.created_at || "")
        )
      )[0] || null
  );
}

async function reviewAudit({
  workDate,
  employeeId,
  nonce,
  decision,
  notes,
  reviewedBy,
}) {
  const audit = await getLatestAudit({
    workDate,
    employeeId,
    nonce,
  });

  if (!audit) {
    throw new AppError(
      "Audit verifikasi absensi tidak ditemukan.",
      404,
      "AUDIT_NOT_FOUND"
    );
  }

  const review = {
    decision,
    notes: notes || null,
    reviewed_at: nowIso(),
    reviewed_by: reviewedBy || "manager",
  };

  await db
    .ref(`${AUDIT_PATH}/${workDate}/${employeeId}/${audit.nonce}/review`)
    .set(review);

  return { ...audit, review };
}

module.exports = {
  nowIso,
  ttlSeconds,
  randomToken,
  createAttendanceChallenge,
  consumeAttendanceChallenge,
  writeAudit,
  getAuditsForDate,
  getLatestAudit,
  reviewAudit,
  AUDIT_PATH,
};
