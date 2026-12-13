const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const attendanceService = require("../services/attendance.service");

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = ["present", "late", "absent", "leave"];

function requireText(value, label) {
  const text = String(value || "").trim();
  if (!text) throw new AppError(`${label} wajib diisi`, 400);
  return text;
}

function parseTime(value, label) {
  const time = String(value || "").trim();
  if (!TIME_PATTERN.test(time)) {
    throw new AppError(`${label} harus berformat HH:MM`, 400);
  }
  return time;
}

function parseDate(value, label) {
  const date = String(value || "").trim();
  if (!DATE_PATTERN.test(date)) {
    throw new AppError(`${label} harus berformat YYYY-MM-DD`, 400);
  }

  const parsed = new Date(`${date}T00:00:00Z`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    throw new AppError(`${label} bukan tanggal yang valid`, 400);
  }

  return date;
}

function parseStatus(value) {
  const status = String(value || "").trim();
  if (!STATUSES.includes(status)) {
    throw new AppError(
      `status harus salah satu dari: ${STATUSES.join(", ")}`,
      400
    );
  }
  return status;
}

function optionalDate(value, label) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return undefined;
  }
  return parseDate(value, label);
}

function optionalTime(value, label) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return undefined;
  }
  return parseTime(value, label);
}

function parseAttendancePatch(body) {
  const patch = {};

  if (body.status !== undefined) patch.status = parseStatus(body.status);
  if (body.check_in !== undefined) {
    patch.check_in = optionalTime(body.check_in, "check_in");
  }
  if (body.check_out !== undefined) {
    patch.check_out = optionalTime(body.check_out, "check_out");
  }
  if (body.notes !== undefined) patch.notes = body.notes || null;

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  return patch;
}

async function list(req, res) {
  const employeeId = req.query.employee_id
    ? String(req.query.employee_id).trim()
    : undefined;

  const { date, from, to } = req.query;

  if (date) {
    const rows = await attendanceService.listAttendance({
      date: parseDate(date, "date"),
      employeeId,
    });

    return ok(res, rows);
  }

  if (!from || !to) {
    throw new AppError("Isi query date, atau from dan to (YYYY-MM-DD)", 400);
  }

  const start = parseDate(from, "from");
  const end = parseDate(to, "to");

  if (start > end) {
    throw new AppError("from tidak boleh lebih besar dari to", 400);
  }

  const rows = await attendanceService.listAttendance({
    from: start,
    to: end,
    employeeId,
  });

  return ok(res, rows);
}

async function detail(req, res) {
  const row = await attendanceService.getAttendance(
    parseDate(req.params.date, "date"),
    requireText(req.params.employeeId, "employee_id")
  );

  return ok(res, row);
}

async function checkIn(req, res) {
  const row = await attendanceService.checkIn({
    employeeId: requireText(req.body.employee_id, "employee_id"),
    workDate: optionalDate(req.body.work_date, "work_date"),
    checkIn: optionalTime(req.body.check_in, "check_in"),
    notes: req.body.notes,
  });

  return ok(res, row, "Check-in berhasil", 201);
}

async function checkOut(req, res) {
  const row = await attendanceService.checkOut({
    employeeId: requireText(req.body.employee_id, "employee_id"),
    workDate: optionalDate(req.body.work_date, "work_date"),
    checkOut: optionalTime(req.body.check_out, "check_out"),
    notes: req.body.notes,
  });

  return ok(res, row, "Check-out berhasil");
}

async function update(req, res) {
  const row = await attendanceService.updateAttendance({
    workDate: parseDate(req.params.date, "date"),
    employeeId: requireText(req.params.employeeId, "employee_id"),
    patch: parseAttendancePatch(req.body),
  });

  return ok(res, row, "Absensi berhasil diperbarui");
}

async function remove(req, res) {
  const row = await attendanceService.deleteAttendance(
    parseDate(req.params.date, "date"),
    requireText(req.params.employeeId, "employee_id")
  );

  return ok(res, row, "Absensi berhasil dihapus");
}

module.exports = { list, detail, checkIn, checkOut, update, remove };
