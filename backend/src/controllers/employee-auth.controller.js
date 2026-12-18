const bcrypt = require("bcryptjs");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const db = require("../config/firebase");
const {
  signEmployeeToken,
  signManagerToken,
} = require("../utils/token");

function managerConfig() {
  const email = String(process.env.MANAGER_EMAIL || "")
    .trim()
    .toLowerCase();
  const password = String(process.env.MANAGER_PASSWORD || "");

  return { email, password };
}

function managerUser(email) {
  return {
    id: "birona-manager",
    name: "BIRONA Administrator",
    email,
    role: "manager",
  };
}

function employeeUser(employeeId, employee) {
  return {
    id: employeeId,
    employee_id: employeeId,
    name: employee.name,
    email: employee.email,
    position: employee.position || null,
    role: "employee",
  };
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

// Cocokkan email tanpa membedakan huruf besar/kecil. Data karyawan dibaca
// langsung dari node employees supaya login tidak bergantung pada index
// Firebase atau format email yang tersimpan.
async function findEmployeeByEmail(email) {
  const target = normalizeEmail(email);
  if (!target) return null;

  const snapshot = await db.ref("employees").once("value");
  const employees = snapshot.val() || {};

  const matches = Object.entries(employees).filter(
    ([, employee]) =>
      employee && normalizeEmail(employee.email) === target
  );

  if (!matches.length) return null;

  const preferred =
    matches.find(
      ([, employee]) =>
        employee.is_active !== false && Boolean(employee.password_hash)
    ) || matches[0];

  return { employeeId: preferred[0], employee: preferred[1] };
}

async function managerLogin(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const manager = managerConfig();

  if (!manager.email || !manager.password) {
    throw new AppError("Konfigurasi akun Manager belum tersedia", 500);
  }

  if (email !== manager.email || password !== manager.password) {
    throw new AppError("Email atau password Manager salah", 401);
  }

  return ok(
    res,
    {
      token: signManagerToken(),
      user: managerUser(manager.email),
    },
    "Login Manager berhasil"
  );
}

async function employeeLogin(req, res) {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || "");

  if (!email || !password) {
    throw new AppError("Email dan password wajib diisi", 400);
  }

  const match = await findEmployeeByEmail(email);

  if (!match) {
    throw new AppError("Email atau password salah", 401);
  }

  const { employeeId, employee } = match;

  if (!employee || employee.is_active === false) {
    throw new AppError("Akun karyawan tidak aktif", 403);
  }

  if (!employee.password_hash) {
    throw new AppError("Akun karyawan belum memiliki password", 403);
  }

  const validPassword = await bcrypt.compare(
    password,
    employee.password_hash
  );

  if (!validPassword) {
    throw new AppError("Email atau password salah", 401);
  }

  return ok(
    res,
    {
      token: signEmployeeToken(employeeId),
      user: employeeUser(employeeId, employee),
    },
    "Login karyawan berhasil"
  );
}

module.exports = {
  managerLogin,
  employeeLogin,
};
