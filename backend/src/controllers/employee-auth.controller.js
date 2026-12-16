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
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    throw new AppError("Email dan password wajib diisi", 400);
  }

  const snapshot = await db
    .ref("employees")
    .orderByChild("email")
    .equalTo(email)
    .once("value");

  if (!snapshot.exists()) {
    throw new AppError("Email atau password salah", 401);
  }

  const employees = snapshot.val();
  const [employeeId, employee] = Object.entries(employees)[0];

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
