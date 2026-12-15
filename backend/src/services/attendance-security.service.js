const crypto = require("crypto");

const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const CHALLENGES_PATH = "attendanceChallenges";
const DEVICES_PATH = "employeeDevices";
const DEVICE_HISTORY_PATH = "employeeDeviceHistory";
const WEBAUTHN_CHALLENGES_PATH = "webauthnChallenges";
const AUDIT_PATH = "attendanceAudit";
const EMPLOYEES_PATH = "employees";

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

function sanitizeDevice(device) {
  if (!device) return null;

  return {
    device_id: device.device_id,
    status: device.status,
    label: device.label || null,
    transports: device.transports || [],
    credential_device_type: device.credential_device_type || null,
    credential_backed_up: Boolean(device.credential_backed_up),
    registered_at: device.registered_at || null,
    approved_at: device.approved_at || null,
    revoked_at: device.revoked_at || null,
    last_used_at: device.last_used_at || null,
  };
}

async function getEmployee(employeeId) {
  const snapshot = await db
    .ref(`${EMPLOYEES_PATH}/${employeeId}`)
    .once("value");

  return snapshot.val();
}

async function getDevice(employeeId) {
  const snapshot = await db
    .ref(`${DEVICES_PATH}/${employeeId}`)
    .once("value");

  return snapshot.val();
}

async function getDeviceForRegistration(employeeId) {
  const device = await getDevice(employeeId);
  return device || null;
}

async function createAttendanceChallenge({
  employeeId,
  employeeName,
  action,
  deviceId,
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
    device_id: deviceId,
    webauthn_challenge: nonce,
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
  deviceId,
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

  if (challenge.device_id !== deviceId) {
    throw new AppError(
      "Nonce absensi berasal dari perangkat lain.",
      403,
      "NONCE_DEVICE_MISMATCH"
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
    throw new AppError(
      "Nonce absensi sudah pernah dipakai.",
      409,
      "NONCE_ALREADY_USED"
    );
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

  const result = await ref.transaction((current) => {
    if (!current || current.used_at) {
      return;
    }

    return {
      ...current,
      used_at: nowIso(),
      used_ip: ip || null,
      used_user_agent: userAgent || null,
    };
  });

  if (!result.committed) {
    throw new AppError(
      "Nonce absensi sudah pernah dipakai.",
      409,
      "NONCE_ALREADY_USED"
    );
  }

  return challenge;
}

async function saveWebauthnChallenge({
  challengeId,
  employeeId,
  challenge,
  type,
  expiresAt,
}) {
  const id = challengeId || randomToken();

  await db.ref(`${WEBAUTHN_CHALLENGES_PATH}/${id}`).set({
    id,
    employee_id: employeeId,
    challenge,
    type,
    created_at: nowIso(),
    expires_at: expiresAt || expiresAtIso(),
    used_at: null,
  });

  return id;
}

async function consumeWebauthnChallenge({
  challengeId,
  employeeId,
  type,
}) {
  const ref = db.ref(
    `${WEBAUTHN_CHALLENGES_PATH}/${challengeId}`
  );
  const snapshot = await ref.once("value");
  const challenge = snapshot.val();

  if (!challenge) {
    throw new AppError(
      "Challenge WebAuthn tidak ditemukan.",
      400,
      "WEBAUTHN_CHALLENGE_NOT_FOUND"
    );
  }

  if (
    challenge.employee_id !== employeeId ||
    challenge.type !== type
  ) {
    throw new AppError(
      "Challenge WebAuthn tidak valid.",
      403,
      "WEBAUTHN_CHALLENGE_MISMATCH"
    );
  }

  if (challenge.used_at) {
    throw new AppError(
      "Challenge WebAuthn sudah dipakai.",
      409,
      "WEBAUTHN_CHALLENGE_USED"
    );
  }

  if (
    !challenge.expires_at ||
    Date.parse(challenge.expires_at) <= Date.now()
  ) {
    throw new AppError(
      "Challenge WebAuthn sudah kedaluwarsa.",
      410,
      "WEBAUTHN_CHALLENGE_EXPIRED"
    );
  }

  const result = await ref.transaction((current) => {
    if (!current || current.used_at) {
      return;
    }

    return {
      ...current,
      used_at: nowIso(),
    };
  });

  if (!result.committed) {
    throw new AppError(
      "Challenge WebAuthn sudah dipakai.",
      409,
      "WEBAUTHN_CHALLENGE_USED"
    );
  }

  return challenge;
}

async function savePendingDevice({
  employeeId,
  credential,
  label,
  credentialDeviceType,
  credentialBackedUp,
}) {
  const ref = db.ref(`${DEVICES_PATH}/${employeeId}`);
  const snapshot = await ref.once("value");
  const existing = snapshot.val();

  if (existing?.status === "active") {
    throw new AppError(
      "Perangkat aktif sudah terdaftar. Minta manager mencabut perangkat lama terlebih dahulu.",
      409,
      "DEVICE_ALREADY_ACTIVE"
    );
  }

  if (existing?.status === "pending") {
    throw new AppError(
      "Pendaftaran perangkat sedang menunggu persetujuan manager.",
      409,
      "DEVICE_ALREADY_PENDING"
    );
  }

  if (existing) {
    await db
      .ref(
        `${DEVICE_HISTORY_PATH}/${employeeId}/${existing.device_id}`
      )
      .set({
        ...existing,
        archived_at: nowIso(),
      });
  }

  const deviceId = crypto.randomUUID();
  const timestamp = nowIso();

  const payload = {
    device_id: deviceId,
    status: "pending",
    label: label || "Perangkat utama",
    credential_id: credential.id,
    public_key: Buffer.from(
      credential.publicKey
    ).toString("base64url"),
    counter: Number(credential.counter || 0),
    transports: credential.transports || [],
    credential_device_type: credentialDeviceType || null,
    credential_backed_up: Boolean(credentialBackedUp),
    registered_at: timestamp,
    approved_at: null,
    approved_by: null,
    revoked_at: null,
    revoked_by: null,
    last_used_at: null,
  };

  await ref.set(payload);

  return payload;
}

async function approveDevice(employeeId, approvedBy) {
  const ref = db.ref(`${DEVICES_PATH}/${employeeId}`);
  const snapshot = await ref.once("value");
  const device = snapshot.val();

  if (!device) {
    throw new AppError(
      "Perangkat tidak ditemukan.",
      404,
      "DEVICE_NOT_FOUND"
    );
  }

  if (device.status === "active") {
    return device;
  }

  if (device.status !== "pending") {
    throw new AppError(
      "Perangkat tidak dalam status menunggu persetujuan.",
      400,
      "DEVICE_NOT_PENDING"
    );
  }

  const patch = {
    status: "active",
    approved_at: nowIso(),
    approved_by: approvedBy || "manager",
  };

  await ref.update(patch);

  return { ...device, ...patch };
}

async function revokeDevice(employeeId, revokedBy) {
  const ref = db.ref(`${DEVICES_PATH}/${employeeId}`);
  const snapshot = await ref.once("value");
  const device = snapshot.val();

  if (!device) {
    throw new AppError(
      "Perangkat tidak ditemukan.",
      404,
      "DEVICE_NOT_FOUND"
    );
  }

  if (device.status === "revoked") {
    return device;
  }

  await db
    .ref(
      `${DEVICE_HISTORY_PATH}/${employeeId}/${device.device_id}`
    )
    .set({
      ...device,
      archived_at: nowIso(),
    });

  const patch = {
    status: "revoked",
    revoked_at: nowIso(),
    revoked_by: revokedBy || "manager",
  };

  await ref.update(patch);

  return { ...device, ...patch };
}

async function updateDeviceCounter({
  employeeId,
  credentialId,
  newCounter,
}) {
  const ref = db.ref(`${DEVICES_PATH}/${employeeId}`);

  const result = await ref.transaction((current) => {
    if (
      !current ||
      current.status !== "active" ||
      current.credential_id !== credentialId
    ) {
      return;
    }

    return {
      ...current,
      counter: Math.max(
        Number(current.counter || 0),
        Number(newCounter || 0)
      ),
      last_used_at: nowIso(),
    };
  });

  if (!result.committed) {
    throw new AppError(
      "Perangkat berubah saat verifikasi. Coba lagi.",
      409,
      "DEVICE_CHANGED"
    );
  }

  return result.snapshot.val();
}

async function listDevices({ status }) {
  const [employeesSnapshot, devicesSnapshot] = await Promise.all([
    db.ref(EMPLOYEES_PATH).once("value"),
    db.ref(DEVICES_PATH).once("value"),
  ]);

  const employees = employeesSnapshot.val() || {};
  const devices = devicesSnapshot.val() || {};
  const filter =
    status && status !== "all" ? String(status) : null;

  return Object.entries(devices)
    .map(([employeeId, device]) => {
      const employee = employees[employeeId] || {};

      return {
        employee_id: employeeId,
        employee_name: employee.name || null,
        employee_email: employee.email || null,
        ...sanitizeDevice(device),
      };
    })
    .filter((device) => !filter || device.status === filter)
    .sort((a, b) =>
      String(a.employee_name || a.employee_id).localeCompare(
        String(b.employee_name || b.employee_id)
      )
    );
}

async function getDeviceStatus(employeeId) {
  const device = await getDevice(employeeId);

  if (!device) {
    return {
      status: "none",
      device: null,
    };
  }

  return {
    status: device.status || "none",
    device: sanitizeDevice(device),
  };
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
  deviceId,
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
      device_id: deviceId || null,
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
  getEmployee,
  getDevice,
  getDeviceForRegistration,
  sanitizeDevice,
  createAttendanceChallenge,
  consumeAttendanceChallenge,
  saveWebauthnChallenge,
  consumeWebauthnChallenge,
  savePendingDevice,
  approveDevice,
  revokeDevice,
  updateDeviceCounter,
  listDevices,
  getDeviceStatus,
  writeAudit,
  getAuditsForDate,
  getLatestAudit,
  reviewAudit,
  AUDIT_PATH,
};
