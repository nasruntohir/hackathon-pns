const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const ATTENDANCE_PATH = "attendance";
const EMPLOYEES_PATH = "employees";
const SCHEDULES_PATH = "shiftSchedules";

function nowIso() {
  return new Date().toISOString();
}

function todayWIB() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

function timeWIB() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

function flattenAttendance(value) {
  const rows = [];

  for (const [workDate, dayValue] of Object.entries(value || {})) {
    for (const [employeeId, item] of Object.entries(dayValue || {})) {
      rows.push({
        employee_id: employeeId,
        work_date: workDate,
        ...item,
      });
    }
  }

  return rows;
}

function filterAndSort(rows, employeeId) {
  return rows
    .filter((row) => !employeeId || row.employee_id === employeeId)
    .sort(
      (a, b) =>
        String(a.work_date).localeCompare(String(b.work_date)) ||
        String(a.employee_name || "").localeCompare(String(b.employee_name || ""))
    );
}

async function getEmployee(employeeId) {
  const snapshot = await db
    .ref(`${EMPLOYEES_PATH}/${employeeId}`)
    .once("value");

  const employee = snapshot.val();

  if (!employee) {
    throw new AppError("Karyawan tidak ditemukan", 404, "EMPLOYEE_NOT_FOUND");
  }

  if (employee.is_active === false) {
    throw new AppError("Karyawan tidak aktif", 400, "EMPLOYEE_INACTIVE");
  }

  return employee;
}

async function getScheduleStartTime(workDate, employeeId) {
  const snapshot = await db
    .ref(`${SCHEDULES_PATH}/${workDate}/${employeeId}`)
    .once("value");

  return snapshot.val()?.start_time || null;
}

async function listAttendance({ date, from, to, employeeId }) {
  if (date) {
    const snapshot = await db
      .ref(`${ATTENDANCE_PATH}/${date}`)
      .once("value");

    return filterAndSort(
      flattenAttendance({ [date]: snapshot.val() }),
      employeeId
    );
  }

  const snapshot = await db
    .ref(ATTENDANCE_PATH)
    .orderByKey()
    .startAt(from)
    .endAt(to)
    .once("value");

  return filterAndSort(flattenAttendance(snapshot.val()), employeeId);
}

async function getAttendance(workDate, employeeId) {
  const snapshot = await db
    .ref(`${ATTENDANCE_PATH}/${workDate}/${employeeId}`)
    .once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Absensi tidak ditemukan",
      404,
      "ATTENDANCE_NOT_FOUND"
    );
  }

  return { work_date: workDate, employee_id: employeeId, ...snapshot.val() };
}

async function checkIn({ employeeId, workDate, checkIn, notes }) {
  const employee = await getEmployee(employeeId);
  const date = workDate || todayWIB();
  const time = checkIn || timeWIB();

  const ref = db.ref(`${ATTENDANCE_PATH}/${date}/${employeeId}`);
  const existing = await ref.once("value");

  if (existing.exists()) {
    throw new AppError(
      "Karyawan sudah check-in di tanggal tersebut",
      409,
      "ALREADY_CHECKED_IN"
    );
  }

  const startTime = await getScheduleStartTime(date, employeeId);

  const payload = {
    employee_id: employeeId,
    employee_name: employee.name || null,
    work_date: date,
    check_in: time,
    check_out: null,
    status: startTime && time > startTime ? "late" : "present",
    notes: notes || null,
    created_at: nowIso(),
    updated_at: nowIso(),
  };

  await ref.set(payload);

  return payload;
}

async function checkOut({ employeeId, workDate, checkOut: checkOutTime, notes }) {
  const employee = await getEmployee(employeeId);
  const date = workDate || todayWIB();
  const time = checkOutTime || timeWIB();

  const ref = db.ref(`${ATTENDANCE_PATH}/${date}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Belum ada absensi check-in di tanggal tersebut",
      404,
      "NOT_CHECKED_IN"
    );
  }

  const current = snapshot.val();

  if (current.check_out) {
    throw new AppError(
      "Karyawan sudah check-out",
      409,
      "ALREADY_CHECKED_OUT"
    );
  }

  if (time < current.check_in) {
    throw new AppError(
      "check_out tidak boleh sebelum check_in",
      400,
      "INVALID_CHECK_OUT"
    );
  }

  const payload = {
    check_out: time,
    updated_at: nowIso(),
  };

  if (notes !== undefined) payload.notes = notes || null;

  await ref.update(payload);

  return { work_date: date, ...current, ...payload, employee_id: employeeId };
}

async function updateAttendance({ workDate, employeeId, patch }) {
  const ref = db.ref(`${ATTENDANCE_PATH}/${workDate}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Absensi tidak ditemukan",
      404,
      "ATTENDANCE_NOT_FOUND"
    );
  }

  const payload = { ...patch, updated_at: nowIso() };
  await ref.update(payload);

  return {
    work_date: workDate,
    employee_id: employeeId,
    ...snapshot.val(),
    ...payload,
  };
}

async function deleteAttendance(workDate, employeeId) {
  const ref = db.ref(`${ATTENDANCE_PATH}/${workDate}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Absensi tidak ditemukan",
      404,
      "ATTENDANCE_NOT_FOUND"
    );
  }

  await ref.remove();

  return { work_date: workDate, employee_id: employeeId, ...snapshot.val() };
}

module.exports = {
  listAttendance,
  getAttendance,
  checkIn,
  checkOut,
  updateAttendance,
  deleteAttendance,
};
