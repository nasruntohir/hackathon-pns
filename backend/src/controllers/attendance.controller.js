const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { getClientIp } = require("../utils/geo");
const attendanceService = require("../services/attendance.service");

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = ["present", "late", "absent", "leave"];
const ACTIONS = ["check_in", "check_out"];

// ==========================================
// VALIDATION HELPERS
// ==========================================

function requireText(value, label) {
  const text = String(value || "").trim();

  if (!text) {
    throw new AppError(`${label} wajib diisi`, 400);
  }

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

function parseAction(value) {
  const action = String(value || "").trim();

  if (!ACTIONS.includes(action)) {
    throw new AppError(
      "action harus check_in atau check_out",
      400,
      "INVALID_ATTENDANCE_ACTION"
    );
  }

  return action;
}

function parseLiveness(value) {
  if (!value || typeof value !== "object") {
    throw new AppError(
      "Data liveness wajib dikirim",
      400,
      "LIVENESS_REQUIRED"
    );
  }

  return value;
}

function optionalDate(value, label) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return undefined;
  }

  return parseDate(value, label);
}

function optionalTime(value, label) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return undefined;
  }

  return parseTime(value, label);
}

// ==========================================
// GPS VALIDATION
// ==========================================

function parseLocation(value) {
  if (!value || typeof value !== "object") {
    throw new AppError("Data lokasi GPS wajib diisi", 400);
  }

  const latitude = Number(value.latitude);
  const longitude = Number(value.longitude);
  const accuracy = Number(value.accuracy);

  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    throw new AppError("Latitude tidak valid", 400);
  }

  if (
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new AppError("Longitude tidak valid", 400);
  }

  if (!Number.isFinite(accuracy) || accuracy < 0) {
    throw new AppError("Akurasi GPS tidak valid", 400);
  }

  return {
    latitude,
    longitude,
    accuracy,
  };
}

// ==========================================
// AUTHENTICATED EMPLOYEE
// ==========================================

function getAuthenticatedEmployeeId(req) {
  if (!req.auth || req.auth.role !== "employee") {
    throw new AppError("Akses khusus karyawan", 403);
  }

  return requireText(req.auth.sub, "Identitas karyawan");
}

// ==========================================
// MANAGER PATCH VALIDATION
// ==========================================

function parseAttendancePatch(body) {
  const patch = {};

  if (body.status !== undefined) {
    patch.status = parseStatus(body.status);
  }

  if (body.check_in !== undefined) {
    patch.check_in = optionalTime(body.check_in, "check_in");
  }

  if (body.check_out !== undefined) {
    patch.check_out = optionalTime(body.check_out, "check_out");
  }

  if (body.notes !== undefined) {
    patch.notes = body.notes || null;
  }

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  return patch;
}

// ==========================================
// MANAGER: LIST ATTENDANCE
// ==========================================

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
    throw new AppError(
      "Isi query date, atau from dan to (YYYY-MM-DD)",
      400
    );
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

// ==========================================
// MANAGER: ATTENDANCE DETAIL
// ==========================================

async function detail(req, res) {
  const row = await attendanceService.getAttendance(
    parseDate(req.params.date, "date"),
    requireText(req.params.employeeId, "employee_id")
  );

  return ok(res, row);
}

// ==========================================
// EMPLOYEE: TODAY STATUS
// ==========================================

async function today(req, res) {
  const employeeId = getAuthenticatedEmployeeId(req);
  const row = await attendanceService.getTodayAttendance(employeeId);
  return ok(res, row);
}

async function history(req, res) {
  const employeeId = getAuthenticatedEmployeeId(req);
  const month = String(req.query.month || "").trim();
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);

  if (!match) {
    throw new AppError("month harus berformat YYYY-MM", 400);
  }

  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  if (year < 1900) {
    throw new AppError("month harus menggunakan tahun 1900 atau lebih", 400);
  }

  const from = `${month}-01`;
  const to = new Date(Date.UTC(year, monthNumber, 0))
    .toISOString()
    .slice(0, 10);
  const rows = await attendanceService.listEmployeeAttendance({
    from,
    to,
    employeeId,
  });

  return ok(res, rows);
}

// ==========================================
// EMPLOYEE: START SECURE ATTENDANCE
// ==========================================

async function start(req, res) {
  const employeeId = getAuthenticatedEmployeeId(req);

  const row = await attendanceService.startAttendance({
    employeeId,
    action: parseAction(req.body.action),
    shiftId: req.body.shift_id
      ? requireText(req.body.shift_id, "shift_id")
      : null,
    ip: getClientIp(req),
    userAgent: req.headers["user-agent"] || null,
  });

  return ok(
    res,
    row,
    "Sesi absensi dibuat. Selesaikan verifikasi liveness.",
    201
  );
}

// ==========================================
// EMPLOYEE: SUBMIT SECURE ATTENDANCE
// ==========================================

async function submit(req, res) {
  const employeeId = getAuthenticatedEmployeeId(req);

  const row = await attendanceService.submitAttendance({
    employeeId,
    nonce: requireText(req.body.nonce, "nonce"),
    action: parseAction(req.body.action),
    shiftId: req.body.shift_id
      ? requireText(req.body.shift_id, "shift_id")
      : null,
    photoBase64: requireText(
      req.body.photo_base64,
      "photo_base64"
    ),
    location: parseLocation(req.body.location),
    liveness: parseLiveness(req.body.liveness),
    notes:
      req.body.notes === undefined
        ? undefined
        : String(req.body.notes).trim(),
    ip: getClientIp(req),
    userAgent: req.headers["user-agent"] || null,
  });

  return ok(
    res,
    row,
    row.result === "ACCEPTED"
      ? "Absensi berhasil diverifikasi."
      : "Absensi tersimpan dan ditandai untuk ditinjau manager.",
    201
  );
}

// ==========================================
// EMPLOYEE: LEGACY CHECK IN
// ==========================================

async function checkIn(req, res) {
  // Identitas diambil dari JWT, bukan dari request body.
  const employeeId = getAuthenticatedEmployeeId(req);

  const photoBase64 = requireText(
    req.body.photo_base64,
    "photo_base64"
  );

  const location = parseLocation(req.body.location);

  const row = await attendanceService.checkIn({
    employeeId,
    shiftId: req.body.shift_id ? String(req.body.shift_id).trim() : null,
    workDate: undefined,
    checkIn: undefined,
    notes: req.body.notes || "Absensi melalui aplikasi BIRONA",
    photoBase64,
    location,
  });

  return ok(res, row, "Absensi berhasil disimpan", 201);
}

// ==========================================
// EMPLOYEE: CHECK OUT
// ==========================================

async function checkOut(req, res) {
  // Identitas karyawan juga diambil dari JWT.
  const employeeId = getAuthenticatedEmployeeId(req);

  const row = await attendanceService.checkOut({
    employeeId,
    workDate: undefined,
    checkOut: undefined,
    notes: req.body.notes,
  });

  return ok(res, row, "Check-out berhasil");
}

// ==========================================
// MANAGER: UPDATE ATTENDANCE
// ==========================================

async function update(req, res) {
  const row = await attendanceService.updateAttendance({
    workDate: parseDate(req.params.date, "date"),
    employeeId: requireText(
      req.params.employeeId,
      "employee_id"
    ),
    patch: parseAttendancePatch(req.body),
  });

  return ok(res, row, "Absensi berhasil diperbarui");
}

// ==========================================
// MANAGER: DELETE ATTENDANCE
// ==========================================

async function remove(req, res) {
  const row = await attendanceService.deleteAttendance(
    parseDate(req.params.date, "date"),
    requireText(req.params.employeeId, "employee_id")
  );

  return ok(res, row, "Absensi berhasil dihapus");
}

// ==========================================
// EMPLOYEE: SUBMIT LEAVE
// ==========================================

async function submitLeave(req, res) {
  const employeeId = getAuthenticatedEmployeeId(req);
  const row = await attendanceService.submitLeave({
    employeeId,
    workDate: req.body.date ? parseDate(req.body.date, "date") : undefined,
    reason: req.body.reason ? String(req.body.reason).trim() : null,
    checkIn: req.body.check_in ? parseTime(req.body.check_in, "check_in") : undefined,
    leaveType: req.body.leave_type ? String(req.body.leave_type).trim() : "Izin",
  });
  return ok(res, row, "Izin berhasil diajukan", 201);
}

// ==========================================
// MANAGER: MARK ABSENT
// ==========================================

async function markAbsent(req, res) {
  const employeeId = requireText(req.body.employee_id, "employee_id");
  const row = await attendanceService.markAbsent({
    employeeId,
    workDate: req.body.date ? parseDate(req.body.date, "date") : undefined,
    notes: req.body.notes ? String(req.body.notes).trim() : null,
  });
  return ok(res, row, "Ketidakhadiran berhasil dicatat", 201);
}

// ==========================================
// MANAGER: REVIEW FLAGGED ATTENDANCE
// ==========================================

async function review(req, res) {
  const decision = String(req.body.decision || "")
    .trim()
    .toLowerCase();

  if (!["accepted", "rejected"].includes(decision)) {
    throw new AppError(
      "decision harus accepted atau rejected",
      400,
      "INVALID_REVIEW_DECISION"
    );
  }

  const audit = await attendanceService.reviewAttendance({
    workDate: parseDate(req.params.date, "date"),
    employeeId: requireText(
      req.params.employeeId,
      "employee_id"
    ),
    nonce: req.body.nonce
      ? String(req.body.nonce).trim()
      : null,
    decision,
    notes:
      req.body.notes === undefined
        ? null
        : String(req.body.notes).trim(),
    reviewedBy: req.auth?.sub || "manager",
  });

  return ok(res, audit, "Tinjauan absensi berhasil disimpan.");
}

// ==========================================
// LEGACY ROUTES
// ==========================================

function legacyDisabled(req, res, next) {
  return next(
    new AppError(
      "Endpoint absensi lama dinonaktifkan. Gunakan alur /api/attendance/start dan /api/attendance/submit.",
      410,
      "LEGACY_ATTENDANCE_DISABLED"
    )
  );
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  list,
  detail,
  start,
  submit,
  checkIn,
  checkOut,
  update,
  remove,
  today,
  history,
  submitLeave,
  markAbsent,
  review,
  legacyDisabled,
};
