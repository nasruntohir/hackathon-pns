const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const securityService = require("../services/attendance-security.service");
const webauthnService = require("../services/webauthn.service");

function requireText(value, label) {
  const text = String(value || "").trim();

  if (!text) {
    throw new AppError(`${label} wajib diisi`, 400);
  }

  return text;
}

function getEmployeeId(req) {
  if (!req.auth || req.auth.role !== "employee") {
    throw new AppError("Akses khusus karyawan", 403);
  }

  return requireText(req.auth.sub, "Identitas karyawan");
}

async function getActiveEmployee(employeeId) {
  const employee = await securityService.getEmployee(employeeId);

  if (!employee) {
    throw new AppError(
      "Karyawan tidak ditemukan",
      404,
      "EMPLOYEE_NOT_FOUND"
    );
  }

  if (employee.is_active === false) {
    throw new AppError(
      "Karyawan tidak aktif",
      403,
      "EMPLOYEE_INACTIVE"
    );
  }

  return employee;
}

async function status(req, res) {
  const employeeId = getEmployeeId(req);
  const result = await securityService.getDeviceStatus(employeeId);

  return ok(res, result);
}

async function registrationOptions(req, res) {
  const employeeId = getEmployeeId(req);
  const employee = await getActiveEmployee(employeeId);
  const existing =
    await securityService.getDeviceForRegistration(employeeId);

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

  // Perangkat berstatus revoked boleh mendaftar ulang. Status active
  // tetap diblokir di atas agar tetap satu perangkat per karyawan.
  const options = await webauthnService.generateRegistration({
    employeeId,
    employee,
    excludeCredentials: [],
  });

  const challengeId = securityService.randomToken();
  const expiresAt = new Date(
    Date.now() + securityService.ttlSeconds() * 1000
  ).toISOString();

  await securityService.saveWebauthnChallenge({
    challengeId,
    employeeId,
    challenge: options.challenge,
    type: "registration",
    expiresAt,
  });

  return ok(
    res,
    {
      challenge_id: challengeId,
      options,
      expires_at: expiresAt,
    },
    "Challenge pendaftaran perangkat dibuat.",
    201
  );
}

async function verifyRegistration(req, res) {
  const employeeId = getEmployeeId(req);

  const challengeId = requireText(
    req.body.challenge_id,
    "challenge_id"
  );
  const response = req.body.response;

  if (!response || typeof response !== "object") {
    throw new AppError(
      "Respons WebAuthn wajib dikirim.",
      400,
      "WEBAUTHN_RESPONSE_REQUIRED"
    );
  }

  const challenge =
    await securityService.consumeWebauthnChallenge({
      challengeId,
      employeeId,
      type: "registration",
    });

  const registrationInfo =
    await webauthnService.verifyRegistration({
      response,
      expectedChallenge: challenge.challenge,
    });

  const label = req.body.device_label
    ? String(req.body.device_label).trim().slice(0, 80)
    : "Perangkat utama";

  const device = await securityService.savePendingDevice({
    employeeId,
    credential: registrationInfo.credential,
    label,
    credentialDeviceType:
      registrationInfo.credentialDeviceType,
    credentialBackedUp: registrationInfo.credentialBackedUp,
  });

  return ok(
    res,
    {
      status: device.status,
      device: securityService.sanitizeDevice(device),
    },
    "Perangkat terdaftar. Menunggu persetujuan manager.",
    201
  );
}

async function list(req, res) {
  const rows = await securityService.listDevices({
    status: req.query.status
      ? String(req.query.status).trim()
      : null,
  });

  return ok(res, rows);
}

async function approve(req, res) {
  const employeeId = requireText(
    req.params.employeeId,
    "employee_id"
  );

  await getActiveEmployee(employeeId);

  const device = await securityService.approveDevice(
    employeeId,
    req.auth?.sub || "manager"
  );

  return ok(
    res,
    securityService.sanitizeDevice(device),
    "Perangkat berhasil disetujui."
  );
}

async function revoke(req, res) {
  const employeeId = requireText(
    req.params.employeeId,
    "employee_id"
  );

  const device = await securityService.revokeDevice(
    employeeId,
    req.auth?.sub || "manager"
  );

  return ok(
    res,
    securityService.sanitizeDevice(device),
    "Perangkat berhasil dicabut."
  );
}

module.exports = {
  status,
  registrationOptions,
  verifyRegistration,
  list,
  approve,
  revoke,
};
