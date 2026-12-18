
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { normalizePhone } = require("../utils/phone");
const employeeService = require("../services/employee.service");

function requireText(value, label) {
  const text = String(value || "").trim();

  if (!text) {
    throw new AppError(`${label} wajib diisi`, 400);
  }

  return text;
}

function parseEmail(value) {
  const email = requireText(value, "Email").toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("Format email tidak valid", 400);
  }

  return email;
}

function parsePhone(value) {
  if (value === undefined) return undefined;

  const phone = normalizePhone(value);

  if (!phone) return null;

  if (phone.length < 9) {
    throw new AppError("Nomor WhatsApp tidak valid", 400);
  }

  return phone;
}

function parseEmployeePatch(body) {
  const patch = {};

  if (body.name !== undefined) {
    patch.name = requireText(body.name, "Nama");
  }

  if (body.position !== undefined) {
    patch.position = body.position
      ? String(body.position).trim()
      : null;
  }

  if (body.phone !== undefined) {
    patch.phone = parsePhone(body.phone);
  }

  if (body.email !== undefined) {
    patch.email = parseEmail(body.email);
  }

  if (body.password !== undefined) {
    const password = String(body.password || "");

    if (password) {
      if (password.length < 8) {
        throw new AppError(
          "Password minimal 8 karakter",
          400
        );
      }

      patch.password = password;
    }
  }

  if (body.is_active !== undefined) {
    patch.is_active = Boolean(body.is_active);
  }

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  return patch;
}

async function list(req, res) {
  const activeOnly = String(req.query.active || "") === "1";

  const employees = await employeeService.listEmployees({
    activeOnly,
  });

  return ok(res, employees);
}

async function detail(req, res) {
  const employee = await employeeService.getEmployeeById(
    req.params.id
  );

  return ok(res, employee);
}

async function create(req, res) {
  const name = requireText(req.body.name, "Nama");
  const email = parseEmail(req.body.email);
  const password = String(req.body.password || "");

  if (password.length < 8) {
    throw new AppError(
      "Password minimal 8 karakter",
      400
    );
  }

  const employee = await employeeService.createEmployee({
    name,
    email,
    password,
    position: req.body.position
      ? String(req.body.position).trim()
      : null,
    phone: parsePhone(req.body.phone) || null,
  });

  return ok(
    res,
    employee,
    "Karyawan berhasil dibuat",
    201
  );
}

async function update(req, res) {
  const employee = await employeeService.updateEmployee(
    req.params.id,
    parseEmployeePatch(req.body)
  );

  return ok(res, employee, "Karyawan berhasil diperbarui");
}

async function remove(req, res) {
  const employee = await employeeService.deleteEmployee(
    req.params.id
  );

  return ok(res, employee, "Karyawan berhasil dihapus");
}

module.exports = {
  list,
  detail,
  create,
  update,
  remove,
};
