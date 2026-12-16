const bcrypt = require("bcryptjs");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const db = require("../config/firebase");
const {
  signEmployeeToken,
  signManagerToken,
} = require("../utils/token");
const {
  beginLoginOtp,
  resendLoginOtp,
  verifyLoginOtp,
} = require("../services/otp.service");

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

  const challenge = await beginLoginOtp({
    role: "manager",
    email: manager.email,
  });

  return ok(
    res,
    {
      otp_required: true,
      ...challenge,
    },
    "Kode OTP telah dikirim ke email Manager"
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

  const challenge = await beginLoginOtp({
    role: "employee",
    email,
    employeeId,
  });

  return ok(
    res,
    {
      otp_required: true,
      ...challenge,
    },
    "Kode OTP telah dikirim ke email karyawan"
  );
}

async function verifyOtp(req, res) {
  const challengeId = req.body.challenge_id || req.body.challengeId;
  const code = req.body.code;

  const verified = await verifyLoginOtp({ challengeId, code });

  if (verified.role === "manager") {
    const manager = managerConfig();

    if (!manager.email || verified.email !== manager.email) {
      throw new AppError(
        "Akun Manager tidak lagi tersedia. Silakan login ulang.",
        403,
        "MANAGER_NOT_AVAILABLE"
      );
    }

    const token = signManagerToken();

    return ok(
      res,
      {
        token,
        user: managerUser(manager.email),
      },
      "Login Manager berhasil"
    );
  }

  if (verified.role === "employee") {
    if (!verified.employee_id) {
      throw new AppError(
        "Akun karyawan tidak ditemukan. Silakan login ulang.",
        401,
        "EMPLOYEE_NOT_AVAILABLE"
      );
    }

    const snapshot = await db
      .ref(`employees/${verified.employee_id}`)
      .once("value");
    const employee = snapshot.val();

    if (
      !employee ||
      employee.is_active === false ||
      String(employee.email || "").trim().toLowerCase() !== verified.email
    ) {
      throw new AppError(
        "Akun karyawan tidak aktif. Silakan login ulang.",
        403,
        "EMPLOYEE_NOT_AVAILABLE"
      );
    }

    const token = signEmployeeToken(verified.employee_id);

    return ok(
      res,
      {
        token,
        user: employeeUser(verified.employee_id, employee),
      },
      "Login karyawan berhasil"
    );
  }

  throw new AppError("Jenis akun tidak dikenali", 401, "INVALID_ROLE");
}

async function resendOtp(req, res) {
  const challengeId = req.body.challenge_id || req.body.challengeId;
  const challenge = await resendLoginOtp({ challengeId });

  return ok(
    res,
    {
      otp_required: true,
      ...challenge,
    },
    "Kode OTP baru telah dikirim ke email"
  );
}

module.exports = {
  managerLogin,
  employeeLogin,
  verifyOtp,
  resendOtp,
};
