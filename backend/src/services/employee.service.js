
const bcrypt = require("bcryptjs");
const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const EMPLOYEES_PATH = "employees";
const SALT_ROUNDS = 12;

function nowIso() {
  return new Date().toISOString();
}

// Jangan pernah mengirim password_hash ke frontend.
function sanitizeEmployee(employeeId, employee) {
  const {
    password_hash,
    ...safeEmployee
  } = employee || {};

  return {
    id: employeeId,
    ...safeEmployee,
  };
}

async function listEmployees({ activeOnly }) {
  const snapshot = await db
    .ref(EMPLOYEES_PATH)
    .once("value");

  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, item]) => sanitizeEmployee(id, item))
    .filter(
      (employee) =>
        !activeOnly || employee.is_active !== false
    )
    .sort((a, b) =>
      String(a.name || "").localeCompare(
        String(b.name || "")
      )
    );
}

async function getEmployeeById(employeeId) {
  const snapshot = await db
    .ref(`${EMPLOYEES_PATH}/${employeeId}`)
    .once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Karyawan tidak ditemukan",
      404,
      "EMPLOYEE_NOT_FOUND"
    );
  }

  return sanitizeEmployee(employeeId, snapshot.val());
}

async function createEmployee({
  name,
  email,
  password,
  position,
  phone,
}) {
  // Periksa apakah email sudah digunakan.
  const existing = await db
    .ref(EMPLOYEES_PATH)
    .orderByChild("email")
    .equalTo(email)
    .once("value");

  if (existing.exists()) {
    throw new AppError(
      "Email sudah digunakan oleh karyawan lain",
      409,
      "EMAIL_ALREADY_EXISTS"
    );
  }

  // Hash password sebelum disimpan ke Firebase.
  const passwordHash = await bcrypt.hash(
    password,
    SALT_ROUNDS
  );

  const ref = db.ref(EMPLOYEES_PATH).push();
  const timestamp = nowIso();

  const payload = {
    name,
    email,
    password_hash: passwordHash,
    position: position || null,
    phone: phone || null,
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  // Password hash tidak dikirim ke frontend.
  return sanitizeEmployee(ref.key, payload);
}

async function updateEmployee(employeeId, patch) {
  const ref = db.ref(
    `${EMPLOYEES_PATH}/${employeeId}`
  );

  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Karyawan tidak ditemukan",
      404,
      "EMPLOYEE_NOT_FOUND"
    );
  }

  const payload = {
    ...patch,
    updated_at: nowIso(),
  };

  await ref.update(payload);

  return sanitizeEmployee(employeeId, {
    ...snapshot.val(),
    ...payload,
  });
}

async function deactivateEmployee(employeeId) {
  const ref = db.ref(
    `${EMPLOYEES_PATH}/${employeeId}`
  );

  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Karyawan tidak ditemukan",
      404,
      "EMPLOYEE_NOT_FOUND"
    );
  }

  const payload = {
    is_active: false,
    updated_at: nowIso(),
  };

  await ref.update(payload);

  return sanitizeEmployee(employeeId, {
    ...snapshot.val(),
    ...payload,
  });
}

module.exports = {
  listEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
};
