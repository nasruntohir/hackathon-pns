const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const shiftService = require("../services/shift.service");

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = ["scheduled", "completed", "absent", "cancelled"];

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

function parseTemplatePatch(body) {
  const patch = {};

  if (body.name !== undefined) patch.name = requireText(body.name, "name");
  if (body.start_time !== undefined) {
    patch.start_time = parseTime(body.start_time, "start_time");
  }
  if (body.end_time !== undefined) {
    patch.end_time = parseTime(body.end_time, "end_time");
  }
  if (body.is_active !== undefined) {
    patch.is_active = Boolean(body.is_active);
  }
  if (body.days !== undefined) {
    patch.days = body.days;
  }

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  return patch;
}

async function listTemplates(req, res) {
  const templates = await shiftService.listTemplates();
  return ok(res, templates);
}

async function createTemplate(req, res) {
  const template = await shiftService.createTemplate({
    name: requireText(req.body.name, "name"),
    startTime: parseTime(req.body.start_time, "start_time"),
    endTime: parseTime(req.body.end_time, "end_time"),
    days: req.body.days || null,
  });

  return ok(res, template, "Template shift berhasil dibuat", 201);
}

async function updateTemplate(req, res) {
  const template = await shiftService.updateTemplate(
    req.params.id,
    parseTemplatePatch(req.body)
  );

  return ok(res, template, "Template shift berhasil diperbarui");
}

async function deleteTemplate(req, res) {
  const template = await shiftService.deactivateTemplate(req.params.id);
  return ok(res, template, "Template shift berhasil dinonaktifkan");
}

async function listSchedules(req, res) {
  const employeeId = req.query.employee_id
    ? String(req.query.employee_id).trim()
    : undefined;

  const { date, from, to } = req.query;

  if (date) {
    const schedules = await shiftService.listSchedules({
      date: parseDate(date, "date"),
      employeeId,
    });

    return ok(res, schedules);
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

  const schedules = await shiftService.listSchedules({
    from: start,
    to: end,
    employeeId,
  });

  return ok(res, schedules);
}

async function createSchedule(req, res) {
  const schedule = await shiftService.createSchedule({
    employeeId: requireText(req.body.employee_id, "employee_id"),
    templateId: requireText(req.body.shift_template_id, "shift_template_id"),
    workDate: parseDate(req.body.work_date, "work_date"),
    notes: req.body.notes,
  });

  return ok(res, schedule, "Jadwal shift berhasil dibuat", 201);
}

async function updateSchedule(req, res) {
  const templateId = req.body.shift_template_id;
  const status = req.body.status;
  const notes = req.body.notes;

  if (
    templateId === undefined &&
    status === undefined &&
    notes === undefined
  ) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  const schedule = await shiftService.updateSchedule({
    workDate: parseDate(req.params.date, "date"),
    employeeId: requireText(req.params.employeeId, "employee_id"),
    templateId:
      templateId === undefined
        ? undefined
        : requireText(templateId, "shift_template_id"),
    status: status === undefined ? undefined : parseStatus(status),
    notes,
  });

  return ok(res, schedule, "Jadwal shift berhasil diperbarui");
}

async function deleteSchedule(req, res) {
  const schedule = await shiftService.deleteSchedule({
    workDate: parseDate(req.params.date, "date"),
    employeeId: requireText(req.params.employeeId, "employee_id"),
  });

  return ok(res, schedule, "Jadwal shift berhasil dihapus");
}

module.exports = {
  listTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  listSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
};
