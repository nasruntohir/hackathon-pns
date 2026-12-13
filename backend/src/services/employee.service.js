const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const EMPLOYEES_PATH = "employees";

function nowIso() {
  return new Date().toISOString();
}

async function listEmployees({ activeOnly }) {
  const snapshot = await db.ref(EMPLOYEES_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, item]) => ({ id, ...item }))
    .filter((employee) => !activeOnly || employee.is_active !== false)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

async function getEmployeeById(employeeId) {
  const snapshot = await db
    .ref(`${EMPLOYEES_PATH}/${employeeId}`)
    .once("value");

  if (!snapshot.exists()) {
    throw new AppError("Karyawan tidak ditemukan", 404, "EMPLOYEE_NOT_FOUND");
  }

  return { id: employeeId, ...snapshot.val() };
}

async function createEmployee({ name, position, phone }) {
  const ref = db.ref(EMPLOYEES_PATH).push();
  const timestamp = nowIso();

  const payload = {
    name,
    position: position || null,
    phone: phone || null,
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  return { id: ref.key, ...payload };
}

async function updateEmployee(employeeId, patch) {
  const ref = db.ref(`${EMPLOYEES_PATH}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Karyawan tidak ditemukan", 404, "EMPLOYEE_NOT_FOUND");
  }

  const payload = { ...patch, updated_at: nowIso() };
  await ref.update(payload);

  return { id: employeeId, ...snapshot.val(), ...payload };
}

async function deactivateEmployee(employeeId) {
  const ref = db.ref(`${EMPLOYEES_PATH}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Karyawan tidak ditemukan", 404, "EMPLOYEE_NOT_FOUND");
  }

  const payload = { is_active: false, updated_at: nowIso() };
  await ref.update(payload);

  return { id: employeeId, ...snapshot.val(), ...payload };
}

module.exports = {
  listEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
};
