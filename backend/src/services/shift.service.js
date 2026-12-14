const db = require("../config/firebase");
const AppError = require("../utils/AppError");

const TEMPLATES_PATH = "shiftTemplates";
const SCHEDULES_PATH = "shiftSchedules";
const EMPLOYEES_PATH = "employees";

function nowIso() {
  return new Date().toISOString();
}

function entriesToArray(value) {
  if (!value) return [];
  return Object.entries(value).map(([id, item]) => ({ id, ...item }));
}

function flattenSchedules(value) {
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

async function getTemplate(templateId) {
  const snapshot = await db
    .ref(`${TEMPLATES_PATH}/${templateId}`)
    .once("value");
  return snapshot.val();
}

async function getEmployee(employeeId) {
  const snapshot = await db
    .ref(`${EMPLOYEES_PATH}/${employeeId}`)
    .once("value");
  return snapshot.val();
}

async function ensureDefaultTemplates() {
  const snapshot = await db.ref(TEMPLATES_PATH).once("value");
  if (snapshot.exists()) return;

  const timestamp = nowIso();
  await db.ref(TEMPLATES_PATH).set({
    "shift-pagi": {
      name: "Shift pagi",
      start_time: "08:00",
      end_time: "13:00",
      days: { weekday: true, sat: false, sun: false },
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
    "shift-siang": {
      name: "Shift siang",
      start_time: "13:00",
      end_time: "18:00",
      days: { weekday: true, sat: false, sun: false },
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
    "shift-malam": {
      name: "Shift malam",
      start_time: "18:00",
      end_time: "23:00",
      days: { weekday: true, sat: false, sun: false },
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
  });
}

async function listTemplates() {
  await ensureDefaultTemplates();

  const snapshot = await db.ref(TEMPLATES_PATH).once("value");

  return entriesToArray(snapshot.val())
    .filter((template) => template.is_active !== false)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

async function createTemplate({ name, startTime, endTime, days }) {
  const ref = db.ref(TEMPLATES_PATH).push();
  const timestamp = nowIso();

  const payload = {
    name,
    start_time: startTime,
    end_time: endTime,
    days: days || null,
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  return { id: ref.key, ...payload };
}

async function updateTemplate(templateId, patch) {
  const ref = db.ref(`${TEMPLATES_PATH}/${templateId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Template shift tidak ditemukan", 404);
  }

  const payload = { ...patch, updated_at: nowIso() };
  await ref.update(payload);

  return { id: templateId, ...snapshot.val(), ...payload };
}

async function deactivateTemplate(templateId) {
  const ref = db.ref(`${TEMPLATES_PATH}/${templateId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Template shift tidak ditemukan", 404);
  }

  const payload = { is_active: false, updated_at: nowIso() };
  await ref.update(payload);

  return { id: templateId, ...snapshot.val(), ...payload };
}

async function listSchedules({ date, from, to, employeeId }) {
  if (date) {
    const snapshot = await db
      .ref(`${SCHEDULES_PATH}/${date}`)
      .once("value");

    return filterAndSort(flattenSchedules({ [date]: snapshot.val() }), employeeId);
  }

  const snapshot = await db
    .ref(SCHEDULES_PATH)
    .orderByKey()
    .startAt(from)
    .endAt(to)
    .once("value");

  return filterAndSort(flattenSchedules(snapshot.val()), employeeId);
}

async function createSchedule({ employeeId, templateId, workDate, notes }) {
  const employee = await getEmployee(employeeId);

  if (!employee) {
    throw new AppError("Karyawan tidak ditemukan", 404, "EMPLOYEE_NOT_FOUND");
  }

  if (employee.is_active === false) {
    throw new AppError("Karyawan tidak aktif", 400, "EMPLOYEE_INACTIVE");
  }

  const template = await getTemplate(templateId);

  if (!template) {
    throw new AppError("Template shift tidak ditemukan", 404, "TEMPLATE_NOT_FOUND");
  }

  if (template.is_active === false) {
    throw new AppError("Template shift tidak aktif", 400, "TEMPLATE_INACTIVE");
  }

  const ref = db.ref(`${SCHEDULES_PATH}/${workDate}/${employeeId}`);
  const existing = await ref.once("value");

  if (existing.exists()) {
    throw new AppError(
      "Karyawan sudah punya jadwal shift di tanggal tersebut",
      409,
      "SCHEDULE_EXISTS"
    );
  }

  const timestamp = nowIso();

  const payload = {
    employee_id: employeeId,
    employee_name: employee.name || null,
    shift_template_id: templateId,
    shift_template_name: template.name,
    start_time: template.start_time,
    end_time: template.end_time,
    status: "scheduled",
    notes: notes || null,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await ref.set(payload);

  return { work_date: workDate, ...payload };
}

async function updateSchedule({ workDate, employeeId, templateId, status, notes }) {
  const ref = db.ref(`${SCHEDULES_PATH}/${workDate}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Jadwal shift tidak ditemukan", 404, "SCHEDULE_NOT_FOUND");
  }

  const payload = { updated_at: nowIso() };

  if (templateId !== undefined) {
    const template = await getTemplate(templateId);

    if (!template) {
      throw new AppError("Template shift tidak ditemukan", 404, "TEMPLATE_NOT_FOUND");
    }

    if (template.is_active === false) {
      throw new AppError("Template shift tidak aktif", 400, "TEMPLATE_INACTIVE");
    }

    payload.shift_template_id = templateId;
    payload.shift_template_name = template.name;
    payload.start_time = template.start_time;
    payload.end_time = template.end_time;
  }

  if (status !== undefined) payload.status = status;
  if (notes !== undefined) payload.notes = notes || null;

  await ref.update(payload);

  return {
    work_date: workDate,
    ...snapshot.val(),
    ...payload,
  };
}

async function deleteSchedule({ workDate, employeeId }) {
  const ref = db.ref(`${SCHEDULES_PATH}/${workDate}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Jadwal shift tidak ditemukan", 404, "SCHEDULE_NOT_FOUND");
  }

  await ref.remove();

  return { work_date: workDate, employee_id: employeeId, ...snapshot.val() };
}

module.exports = {
  listTemplates,
  createTemplate,
  updateTemplate,
  deactivateTemplate,
  listSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
};
