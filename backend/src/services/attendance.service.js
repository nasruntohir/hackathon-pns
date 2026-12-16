const crypto = require("crypto");

const db = require("../config/firebase");
const bucket = db.bucket;
const AppError = require("../utils/AppError");
const {
  validateAttendancePhoto,
} = require("../utils/image");
const {
  getOfficeConfig,
  haversineMeters,
  isIpInCidrs,
} = require("../utils/geo");
const securityService = require("./attendance-security.service");

const ATTENDANCE_PATH = "attendance";
const EMPLOYEES_PATH = "employees";
const SCHEDULES_PATH = "shiftSchedules";
const TEMPLATES_PATH = "shiftTemplates";
const PHOTO_FOLDER = "attendance-selfies";

function nowIso() {
  return new Date().toISOString();
}

function todayWIB() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

function todayDayKey() {
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
  }).format(new Date()).toLowerCase();

  if (day === "sat") return "sat";
  if (day === "sun") return "sun";
  return "weekday";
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
        String(a.employee_name || "").localeCompare(
          String(b.employee_name || "")
        )
    );
}

async function getEmployee(employeeId) {
  const snapshot = await db
    .ref(`${EMPLOYEES_PATH}/${employeeId}`)
    .once("value");

  const employee = snapshot.val();

  if (!employee) {
    throw new AppError(
      "Karyawan tidak ditemukan",
      404,
      "EMPLOYEE_NOT_FOUND"
    );
  }

  if (employee.is_active === false) {
    throw new AppError(
      "Karyawan tidak aktif",
      400,
      "EMPLOYEE_INACTIVE"
    );
  }

  return employee;
}

function timeToMinutes(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ""));
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

async function getScheduleStartTime(workDate, employeeId) {
  const snapshot = await db
    .ref(`${SCHEDULES_PATH}/${workDate}/${employeeId}`)
    .once("value");

  return (
    snapshot.val()?.start_time ||
    String(process.env.ATTENDANCE_START_TIME || "08:00").trim()
  );
}

async function getShiftForCheckIn(
  shiftId,
  time,
  { enforceWindow = true } = {}
) {
  if (!shiftId) {
    throw new AppError(
      "Pilih shift sebelum melakukan absensi",
      400,
      "SHIFT_REQUIRED"
    );
  }

  const shiftSnapshot = await db
    .ref(`${TEMPLATES_PATH}/${shiftId}`)
    .once("value");

  if (!shiftSnapshot.exists()) {
    throw new AppError(
      "Shift tidak ditemukan",
      404,
      "SHIFT_NOT_FOUND"
    );
  }

  const shift = shiftSnapshot.val();

  if (shift.is_active === false) {
    throw new AppError(
      "Shift sudah dinonaktifkan manager",
      403,
      "SHIFT_INACTIVE"
    );
  }

  const dayKey = todayDayKey();

  if (shift.days && shift.days[dayKey] !== true) {
    throw new AppError(
      "Shift ini tidak aktif pada hari ini",
      403,
      "SHIFT_NOT_AVAILABLE_TODAY"
    );
  }

  const shiftStart = timeToMinutes(shift.start_time);
  const nowMinutes = timeToMinutes(time);

  if (
    enforceWindow &&
    shiftStart !== null &&
    nowMinutes !== null &&
    nowMinutes > shiftStart
  ) {
    throw new AppError(
      `Waktu absensi masuk Shift ${shift.name} telah ditutup pada ${shift.start_time}`,
      403,
      "ATTENDANCE_WINDOW_CLOSED"
    );
  }

  return shift;
}

function addDaysWorkDate(workDate, days) {
  const [year, month, day] = String(workDate)
    .split("-")
    .map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + days)
  );

  return date.toISOString().slice(0, 10);
}

function workDateTimeMs(workDate, time) {
  if (!workDate || !time) return null;
  return Date.parse(`${workDate}T${time}:00+07:00`);
}

async function findPreviousAttendanceLocation(
  employeeId,
  workDate
) {
  for (let offset = 1; offset <= 7; offset += 1) {
    const date = addDaysWorkDate(workDate, -offset);
    const snapshot = await db
      .ref(`${ATTENDANCE_PATH}/${date}/${employeeId}`)
      .once("value");

    if (!snapshot.exists()) continue;

    const item = snapshot.val();
    const time = item.check_out || item.check_in;
    const previousLocation =
      item.check_out_location || item.location;

    if (previousLocation && time) {
      return {
        work_date: date,
        time,
        location: previousLocation,
      };
    }
  }

  return null;
}

async function evaluateImpossibleTravel({
  employeeId,
  workDate,
  action,
  currentAttendance,
  location,
  currentTime,
}) {
  const previous =
    action === "check_out"
      ? currentAttendance?.location && currentAttendance?.check_in
        ? {
            work_date: workDate,
            time: currentAttendance.check_in,
            location: currentAttendance.location,
          }
        : null
      : await findPreviousAttendanceLocation(
          employeeId,
          workDate
        );

  if (!previous) {
    return {
      checked: false,
      flagged: false,
      reason: "Belum ada lokasi absensi sebelumnya.",
    };
  }

  const previousMs = workDateTimeMs(
    previous.work_date,
    previous.time
  );
  const currentMs = workDateTimeMs(workDate, currentTime);
  const distanceM = haversineMeters(previous.location, location);

  if (
    previousMs === null ||
    currentMs === null ||
    distanceM === null
  ) {
    return {
      checked: false,
      flagged: false,
      reason: "Data waktu/lokasi sebelumnya tidak lengkap.",
    };
  }

  const elapsedSeconds = (currentMs - previousMs) / 1000;

  if (elapsedSeconds <= 0) {
    return {
      checked: false,
      flagged: false,
      reason: "Waktu absensi tidak berurutan.",
    };
  }

  const speedKmh =
    distanceM / 1000 / (elapsedSeconds / 3600);

  const threshold = getOfficeConfig().impossibleTravelKmh;

  return {
    checked: true,
    flagged: speedKmh > threshold,
    distance_m: Math.round(distanceM),
    elapsed_seconds: Math.round(elapsedSeconds),
    speed_kmh: Math.round(speedKmh * 100) / 100,
    threshold_kmh: threshold,
    previous_point: {
      work_date: previous.work_date,
      time: previous.time,
      latitude: previous.location.latitude,
      longitude: previous.location.longitude,
    },
  };
}

function evaluateLiveness(liveness, challenge) {
  const warnings = [];
  const hardReasons = [];

  if (!liveness || typeof liveness !== "object") {
    warnings.push(
      "Data liveness tidak dikirim; absensi perlu ditinjau manager."
    );

    return {
      warnings,
      hardReasons,
      checks: { provided: false },
    };
  }

  if (String(liveness.challenge_id || "") !== challenge.nonce) {
    hardReasons.push(
      "Challenge liveness tidak cocok dengan sesi absensi."
    );
  }

  const facePresent = liveness.face_present === true;
  const motionSupported = liveness.motion_supported === true;
  const motionSamples = Number(liveness.motion_samples || 0);
  const motionConfidence = Number(
    liveness.motion_confidence || 0
  );

  if (!facePresent) {
    warnings.push(
      "Wajah tidak terdeteksi pada frame selfie."
    );
  }

  if (
    motionSupported &&
    (!Number.isFinite(motionConfidence) ||
      motionConfidence < 0.08)
  ) {
    warnings.push(
      "Gerakan liveness terlalu kecil; absensi perlu ditinjau manager."
    );
  }

  return {
    warnings,
    hardReasons,
    checks: {
      provided: true,
      challenge_id: liveness.challenge_id || null,
      face_present: facePresent,
      motion_supported: motionSupported,
      motion_samples: motionSamples,
      motion_confidence: Number.isFinite(motionConfidence)
        ? motionConfidence
        : null,
      completed_at: liveness.completed_at || null,
    },
  };
}

function hideInlinePhoto(photo) {
  if (!photo || typeof photo !== "object") return photo;

  if (
    typeof photo.url === "string" &&
    photo.url.startsWith("data:")
  ) {
    return {
      ...photo,
      url: null,
      inline: true,
    };
  }

  return photo;
}

function summarizeAudits(audits) {
  const list = Object.entries(audits || {})
    .map(([nonce, audit]) => ({ nonce, ...audit }))
    .sort((a, b) =>
      String(b.created_at || "").localeCompare(
        String(a.created_at || "")
      )
    );

  if (!list.length) {
    return {
      security: null,
      security_actions: {},
    };
  }

  const actions = {};

  for (const audit of list) {
    if (!actions[audit.action]) {
      actions[audit.action] = audit;
    }
  }

  return {
    security: list[0],
    security_actions: actions,
  };
}

async function attachAudits(rows) {
  const dates = [...new Set(rows.map((row) => row.work_date))];
  const maps = {};

  await Promise.all(
    dates.map(async (date) => {
      maps[date] = await securityService.getAuditsForDate(
        date
      );
    })
  );

  return rows.map((row) => {
    const employeeAudits =
      maps[row.work_date]?.[row.employee_id] || {};

    return {
      ...row,
      photo: hideInlinePhoto(row.photo),
      check_out_photo: hideInlinePhoto(row.check_out_photo),
      ...summarizeAudits(employeeAudits),
    };
  });
}

// ==========================================
// VALIDATE AND UPLOAD SELFIE
// ==========================================

async function persistAttendancePhoto({
  image,
  employeeId,
  workDate,
}) {
  if (!bucket) {
    const dataUrl = `data:${image.mimeType};base64,${image.buffer.toString("base64")}`;

    return {
      file: null,
      photoUrl: dataUrl,
      photoPath: null,
      photoSize: image.size,
      photoContentType: image.mimeType,
      photoWidth: image.width,
      photoHeight: image.height,
      dataUrl,
    };
  }

  const fileName = `${PHOTO_FOLDER}/${workDate}/${employeeId}/${crypto.randomUUID()}.${image.extension}`;
  const file = bucket.file(fileName);
  const downloadToken = crypto.randomUUID();

  try {
    await file.save(image.buffer, {
      resumable: false,
      metadata: {
        contentType: image.mimeType,
        metadata: {
          firebaseStorageDownloadTokens: downloadToken,
          employeeId,
          workDate,
          photoWidth: String(image.width),
          photoHeight: String(image.height),
        },
      },
    });
  } catch (error) {
    console.error(
      "Firebase Storage gagal; foto disimpan di Realtime Database:",
      error.message
    );

    const dataUrl = `data:${image.mimeType};base64,${image.buffer.toString("base64")}`;

    return {
      file: null,
      photoUrl: dataUrl,
      photoPath: null,
      photoSize: image.size,
      photoContentType: image.mimeType,
      photoWidth: image.width,
      photoHeight: image.height,
      dataUrl,
    };
  }

  const photoUrl =
    `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/` +
    `${encodeURIComponent(fileName)}?alt=media&token=${downloadToken}`;

  return {
    file,
    photoUrl,
    photoPath: fileName,
    photoSize: image.size,
    photoContentType: image.mimeType,
    photoWidth: image.width,
    photoHeight: image.height,
    dataUrl: null,
  };
}

async function uploadAttendancePhoto(photoBase64, employeeId, workDate) {
  const image = validateAttendancePhoto(photoBase64);
  return persistAttendancePhoto({ image, employeeId, workDate });
}

async function cleanupUploadedPhoto(uploadedPhoto) {
  try {
    if (uploadedPhoto?.file) {
      await uploadedPhoto.file.delete();
    }
  } catch (error) {
    console.error(
      "Gagal membersihkan foto absensi:",
      error.message
    );
  }
}

// ==========================================
// LIST ATTENDANCE
// ==========================================

async function listAttendance({ date, from, to, employeeId }) {
  if (date) {
    const snapshot = await db
      .ref(`${ATTENDANCE_PATH}/${date}`)
      .once("value");

    return attachAudits(
      filterAndSort(
        flattenAttendance({ [date]: snapshot.val() }),
        employeeId
      )
    );
  }

  const snapshot = await db
    .ref(ATTENDANCE_PATH)
    .orderByKey()
    .startAt(from)
    .endAt(to)
    .once("value");

  return attachAudits(
    filterAndSort(
      flattenAttendance(snapshot.val()),
      employeeId
    )
  );
}

async function listEmployeeAttendance({ from, to, employeeId }) {
  const snapshot = await db
    .ref(ATTENDANCE_PATH)
    .orderByKey()
    .startAt(from)
    .endAt(to)
    .once("value");

  return filterAndSort(
    flattenAttendance(snapshot.val()),
    employeeId
  ).map((row) => ({
    work_date: row.work_date,
    status: row.status || "present",
    check_in: row.check_in || null,
    check_out: row.check_out || null,
    scheduled_start: row.scheduled_start || null,
    shift_name: row.shift_name || null,
    leave_type: row.leave_type || null,
  }));
}

// ==========================================
// GET ATTENDANCE DETAIL
// ==========================================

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

  const audits =
    (await securityService.getAuditsForDate(workDate))?.[
      employeeId
    ] || {};

  return {
    work_date: workDate,
    employee_id: employeeId,
    ...snapshot.val(),
    ...summarizeAudits(audits),
  };
}

// ==========================================
// CHECK IN WITH PHOTO AND GPS
// ==========================================

async function checkIn({
  employeeId,
  shiftId,
  workDate,
  checkIn,
  notes,
  photoBase64,
  location,
}) {
  const employee = await getEmployee(employeeId);

  const date = workDate || todayWIB();
  const time = checkIn || timeWIB();

  const shift = await getShiftForCheckIn(shiftId, time);

  const ref = db.ref(
    `${ATTENDANCE_PATH}/${date}/${employeeId}`
  );

  // Periksa terlebih dahulu agar tidak mengunggah foto jika
  // karyawan sudah check-in.
  const existing = await ref.once("value");

  if (existing.exists()) {
    throw new AppError(
      "Karyawan sudah check-in di tanggal tersebut",
      409,
      "ALREADY_CHECKED_IN"
    );
  }

  if (
    !location ||
    !Number.isFinite(location.latitude) ||
    !Number.isFinite(location.longitude) ||
    !Number.isFinite(location.accuracy)
  ) {
    throw new AppError(
      "Data lokasi GPS tidak valid",
      400,
      "INVALID_LOCATION"
    );
  }

  // Upload selfie ke Firebase Storage.
  const uploadedPhoto = await uploadAttendancePhoto(
    photoBase64,
    employeeId,
    date
  );

  try {
    const startTime = shift.start_time;
    const graceMinutes = 0;
    const checkInMinutes = timeToMinutes(time);
    const startMinutes = timeToMinutes(startTime);

    const timestamp = nowIso();

    const payload = {
      employee_id: employeeId,
      employee_name: employee.name || null,
      work_date: date,
      check_in: time,
      check_out: null,
      status: "present",
      scheduled_start: startTime,
      late_grace_minutes: graceMinutes,
      notes: notes || null,

      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      },

      photo: {
        url: uploadedPhoto.photoUrl,
        path: uploadedPhoto.photoPath,
        size: uploadedPhoto.photoSize,
        content_type: uploadedPhoto.photoContentType,
      },

      shift_id: shiftId,
      shift_name: shift.name,

      created_at: timestamp,
      updated_at: timestamp,
    };

    // Transaction mencegah dua permintaan check-in bersamaan
    // membuat dua catatan untuk karyawan yang sama.
    const result = await ref.transaction((current) => {
      if (current !== null) {
        return;
      }

      return payload;
    });

    if (!result.committed) {
      throw new AppError(
        "Karyawan sudah check-in di tanggal tersebut",
        409,
        "ALREADY_CHECKED_IN"
      );
    }

    return payload;
  } catch (error) {
    // Hapus foto jika penyimpanan catatan absensi gagal.
    try {
      if (uploadedPhoto.file) {
        await uploadedPhoto.file.delete();
      }
    } catch (cleanupError) {
      console.error(
        "Gagal membersihkan foto absensi:",
        cleanupError.message
      );
    }

    throw error;
  }
}

// ==========================================
// CHECK OUT
// ==========================================

async function checkOut({
  employeeId,
  workDate,
  checkOut: checkOutTime,
  notes,
}) {
  await getEmployee(employeeId);

  const date = workDate || todayWIB();
  const time = checkOutTime || timeWIB();

  const ref = db.ref(
    `${ATTENDANCE_PATH}/${date}/${employeeId}`
  );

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

  if (notes !== undefined) {
    payload.notes = notes || null;
  }

  await ref.update(payload);

  return {
    work_date: date,
    ...current,
    ...payload,
    employee_id: employeeId,
  };
}

// ==========================================
// UPDATE ATTENDANCE
// ==========================================

async function updateAttendance({
  workDate,
  employeeId,
  patch,
}) {
  const ref = db.ref(
    `${ATTENDANCE_PATH}/${workDate}/${employeeId}`
  );

  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Absensi tidak ditemukan",
      404,
      "ATTENDANCE_NOT_FOUND"
    );
  }

  const payload = {
    ...patch,
    updated_at: nowIso(),
  };

  await ref.update(payload);

  return {
    work_date: workDate,
    employee_id: employeeId,
    ...snapshot.val(),
    ...payload,
  };
}

// ==========================================
// DELETE ATTENDANCE
// ==========================================

async function deleteAttendance(workDate, employeeId) {
  const ref = db.ref(
    `${ATTENDANCE_PATH}/${workDate}/${employeeId}`
  );

  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError(
      "Absensi tidak ditemukan",
      404,
      "ATTENDANCE_NOT_FOUND"
    );
  }

  const attendance = snapshot.val();

  await ref.remove();

  // Hapus foto terkait jika ada.
  for (const photo of [
    attendance.photo,
    attendance.check_out_photo,
  ]) {
    if (!photo?.path || !bucket) continue;

    try {
      await bucket.file(photo.path).delete();
    } catch (error) {
      console.error(
        "Gagal menghapus foto absensi:",
        error.message
      );
    }
  }

  return {
    work_date: workDate,
    employee_id: employeeId,
    ...attendance,
  };
}

// ==========================================
// GET TODAY ATTENDANCE
// ==========================================

async function getTodayAttendance(employeeId) {
  const date = todayWIB();
  const snapshot = await db
    .ref(`${ATTENDANCE_PATH}/${date}/${employeeId}`)
    .once("value");

  if (!snapshot.exists()) {
    return null;
  }

  const audits =
    (await securityService.getAuditsForDate(date))?.[
      employeeId
    ] || {};

  const row = snapshot.val();

  return {
    work_date: date,
    employee_id: employeeId,
    ...row,
    photo: hideInlinePhoto(row.photo),
    check_out_photo: hideInlinePhoto(row.check_out_photo),
    ...summarizeAudits(audits),
  };
}

// ==========================================
// SUBMIT LEAVE
// ==========================================

async function submitLeave({ employeeId, workDate, reason, checkIn, leaveType }) {
  const employee = await getEmployee(employeeId);
  const date = workDate || todayWIB();
  const ref = db.ref(`${ATTENDANCE_PATH}/${date}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (snapshot.exists() && snapshot.val().status !== "absent") {
    throw new AppError("Karyawan sudah memiliki status absensi pada tanggal tersebut", 409);
  }

  const payload = {
    employee_id: employeeId,
    employee_name: employee.name || null,
    work_date: date,
    check_in: checkIn || null,
    check_out: null,
    status: "leave",
    leave_type: leaveType || "Izin",
    notes: reason || null,
    created_at: snapshot.val()?.created_at || nowIso(),
    updated_at: nowIso(),
  };

  await ref.set(payload);
  return payload;
}

// ==========================================
// MARK ABSENT
// ==========================================

async function markAbsent({ employeeId, workDate, notes }) {
  const employee = await getEmployee(employeeId);
  const date = workDate || todayWIB();
  const ref = db.ref(`${ATTENDANCE_PATH}/${date}/${employeeId}`);
  const snapshot = await ref.once("value");

  if (snapshot.exists()) {
    throw new AppError("Karyawan sudah memiliki status absensi pada tanggal tersebut", 409);
  }

  const payload = {
    employee_id: employeeId,
    employee_name: employee.name || null,
    work_date: date,
    check_in: null,
    check_out: null,
    status: "absent",
    notes: notes || "Diinput oleh manager",
    created_at: nowIso(),
    updated_at: nowIso(),
  };

  await ref.set(payload);
  return payload;
}

// ==========================================
// SECURE ATTENDANCE FLOW
// ==========================================

async function startAttendance({
  employeeId,
  action,
  shiftId,
  ip,
  userAgent,
}) {
  const employee = await getEmployee(employeeId);

  const workDate = todayWIB();
  const time = timeWIB();

  if (action === "check_in") {
    const snapshot = await db
      .ref(`${ATTENDANCE_PATH}/${workDate}/${employeeId}`)
      .once("value");

    if (snapshot.exists()) {
      throw new AppError(
        "Karyawan sudah check-in hari ini. Check-in hanya dapat dilakukan satu kali per hari.",
        409,
        "ALREADY_CHECKED_IN"
      );
    }

    await getShiftForCheckIn(shiftId, time, { enforceWindow: false });
  } else if (action === "check_out") {
    const snapshot = await db
      .ref(`${ATTENDANCE_PATH}/${workDate}/${employeeId}`)
      .once("value");

    if (!snapshot.exists() || !snapshot.val().check_in) {
      throw new AppError(
        "Belum ada absensi check-in di tanggal tersebut.",
        404,
        "NOT_CHECKED_IN"
      );
    }

    if (snapshot.val().check_out) {
      throw new AppError(
        "Karyawan sudah check-out.",
        409,
        "ALREADY_CHECKED_OUT"
      );
    }
  } else {
    throw new AppError(
      "Aksi absensi tidak valid.",
      400,
      "INVALID_ATTENDANCE_ACTION"
    );
  }

  const challenge = await securityService.createAttendanceChallenge({
    employeeId,
    employeeName: employee.name,
    action,
    shiftId: shiftId || null,
    workDate,
    ip,
    userAgent,
  });

  return {
    nonce: challenge.nonce,
    action,
    work_date: workDate,
    server_time: challenge.created_at,
    expires_at: challenge.expires_at,
    liveness: {
      challenge_id: challenge.nonce,
      instruction: challenge.liveness_instruction,
      expires_at: challenge.expires_at,
    },
  };
}

async function submitAttendance({
  employeeId,
  nonce,
  action,
  shiftId,
  photoBase64,
  location,
  liveness,
  notes,
  ip,
  userAgent,
}) {
  const employee = await getEmployee(employeeId);

  const challenge =
    await securityService.consumeAttendanceChallenge({
      nonce,
      employeeId,
      action,
      ip,
      userAgent,
    });

  const workDate = challenge.work_date || todayWIB();
  const time = timeWIB();
  const office = getOfficeConfig();

  const checks = {
    location: {
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy,
      max_accuracy_m: office.maxGpsAccuracyM,
      geofence_radius_m: office.radiusM,
      geofence_configured:
        Number.isFinite(office.latitude) &&
        Number.isFinite(office.longitude),
    },
    ip: {
      address: ip || null,
      office_ranges_configured: office.ipConfigured,
      matched_office: null,
    },
    liveness: null,
    photo: null,
    shift: null,
    impossible_travel: null,
  };

  const reasons = [];

  async function reject(reasonList) {
    const uniqueReasons = [
      ...new Set(
        (Array.isArray(reasonList) ? reasonList : [reasonList])
          .map((item) => String(item || "").trim())
          .filter(Boolean)
      ),
    ];

    try {
      await securityService.writeAudit({
        nonce,
        employeeId,
        employeeName: employee.name,
        action,
        workDate,
        result: "REJECTED",
        reasons: uniqueReasons,
        checks,
        shiftId: challenge.shift_id || shiftId || null,
        ip,
        userAgent,
      });
    } catch (error) {
      console.error("Gagal menulis audit penolakan:", error.message);
    }

    throw new AppError(
      uniqueReasons[0] || "Absensi ditolak.",
      422,
      "ATTENDANCE_REJECTED",
      {
        result: "REJECTED",
        reasons: uniqueReasons,
        checks,
      }
    );
  }

  // 1. Validasi foto, ukuran, dimensi, dan metadata.
  let image;

  try {
    image = validateAttendancePhoto(photoBase64);

    checks.photo = {
      valid: true,
      size_bytes: image.size,
      width: image.width,
      height: image.height,
      mime_type: image.mimeType,
      metadata_detected: false,
    };
  } catch (error) {
    checks.photo = {
      valid: false,
      error: error.message,
    };

    return reject(error.message);
  }

  // 2. Akurasi GPS dan geofence kantor (opsional).
  // GPS lokasi tetap wajib dikirim dan dicatat. Akurasi rendah tidak
  // menolak absensi kecuali ATTENDANCE_ENFORCE_GPS_ACCURACY=true.
  // Penolakan radius kantor hanya bila ATTENDANCE_ENFORCE_GEOFENCE=true.
  const gpsAccuracyLow = location.accuracy > office.maxGpsAccuracyM;

  checks.location.accuracy_low = gpsAccuracyLow;
  checks.location.accuracy_enforced = office.enforceGpsAccuracy;

  if (gpsAccuracyLow && office.enforceGpsAccuracy) {
    return reject(
      `Akurasi GPS ${Math.round(location.accuracy)} m melebihi batas ${office.maxGpsAccuracyM} m.`
    );
  }

  if (
    Number.isFinite(office.latitude) &&
    Number.isFinite(office.longitude)
  ) {
    const distance = haversineMeters(location, {
      latitude: office.latitude,
      longitude: office.longitude,
    });

    if (distance === null) {
      return reject("Koordinat lokasi perangkat tidak valid.");
    }

    const effectiveDistance = Math.max(
      0,
      distance - location.accuracy
    );

    checks.location.distance_m = Math.round(distance);
    checks.location.effective_distance_m =
      Math.round(effectiveDistance);
    checks.location.geofence_enforced = office.enforceGeofence;

    if (
      office.enforceGeofence &&
      effectiveDistance > office.radiusM
    ) {
      return reject(
        `Lokasi berada di luar radius kantor (${Math.round(effectiveDistance)} m > ${office.radiusM} m).`
      );
    }
  } else {
    checks.location.geofence_configured = false;
    checks.location.geofence_enforced = false;
  }

  // 3. IP kantor opsional.
  if (office.ipConfigured) {
    const matched = isIpInCidrs(ip, office.cidrs);
    checks.ip.matched_office = matched;

    if (office.requireOfficeIp && !matched) {
      return reject(
        "Absensi harus dilakukan dari jaringan kantor."
      );
    }

    if (office.flagIpMismatch && !matched) {
      reasons.push(
        "IP perangkat tidak berada di jaringan kantor."
      );
    }
  }

  // 4. Liveness challenge dan sensor gerakan.
  const livenessResult = evaluateLiveness(
    liveness,
    challenge
  );

  checks.liveness = livenessResult.checks;

  if (livenessResult.hardReasons.length) {
    return reject(livenessResult.hardReasons);
  }

  reasons.push(...livenessResult.warnings);

  // 5. Shift dan pencegahan absensi ganda.
  const attendanceRef = db.ref(
    `${ATTENDANCE_PATH}/${workDate}/${employeeId}`
  );
  const attendanceSnapshot = await attendanceRef.once("value");
  const currentAttendance = attendanceSnapshot.val();

  let shift = null;

  if (action === "check_in") {
    if (currentAttendance) {
      return reject(
        "Karyawan sudah check-in di tanggal tersebut."
      );
    }

    const effectiveShiftId =
      challenge.shift_id || shiftId;

    if (
      shiftId &&
      challenge.shift_id &&
      shiftId !== challenge.shift_id
    ) {
      return reject(
        "Shift tidak cocok dengan sesi absensi."
      );
    }

    try {
      shift = await getShiftForCheckIn(
        effectiveShiftId,
        time,
        { enforceWindow: false }
      );

      checks.shift = {
        valid: true,
        shift_id: effectiveShiftId,
        shift_name: shift.name,
        start_time: shift.start_time,
        end_time: shift.end_time,
      };
    } catch (error) {
      checks.shift = {
        valid: false,
        error: error.message,
      };

      return reject(error.message);
    }
  } else {
    if (!currentAttendance?.check_in) {
      return reject(
        "Belum ada absensi check-in di tanggal tersebut."
      );
    }

    if (currentAttendance.check_out) {
      return reject("Karyawan sudah check-out.");
    }

    if (time < currentAttendance.check_in) {
      return reject(
        "check_out tidak boleh sebelum check_in."
      );
    }

    checks.shift = {
      valid: true,
      shift_id: currentAttendance.shift_id || null,
      shift_name: currentAttendance.shift_name || null,
    };
  }

  // 6. Deteksi impossible travel.
  const travel = await evaluateImpossibleTravel({
    employeeId,
    workDate,
    action,
    currentAttendance,
    location,
    currentTime: time,
  });

  checks.impossible_travel = travel;

  if (travel.flagged) {
    reasons.push(
      `Perpindahan lokasi tidak wajar (${travel.speed_kmh} km/jam, batas ${travel.threshold_kmh} km/jam).`
    );
  }

  // 7. Simpan selfie setelah seluruh pemeriksaan keras lolos.
  let uploadedPhoto;

  try {
    uploadedPhoto = await persistAttendancePhoto({
      image,
      employeeId,
      workDate,
    });
  } catch (error) {
    return reject(`Foto gagal disimpan: ${error.message}`);
  }

  const photoPayload = {
    url: uploadedPhoto.photoUrl,
    path: uploadedPhoto.photoPath,
    size: uploadedPhoto.photoSize,
    content_type: uploadedPhoto.photoContentType,
    width: uploadedPhoto.photoWidth,
    height: uploadedPhoto.photoHeight,
  };

  let row;

  if (action === "check_in") {
    const timestamp = nowIso();

    const payload = {
      employee_id: employeeId,
      employee_name: employee.name || null,
      work_date: workDate,
      check_in: time,
      check_out: null,
      status:
        (timeToMinutes(time) ?? 0) >
        (timeToMinutes(shift.start_time) ?? 0)
          ? "late"
          : "present",
      scheduled_start: shift.start_time,
      late_grace_minutes: 0,
      notes:
        notes ||
        "Absensi melalui aplikasi BIRONA",

      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      },

      photo: photoPayload,

      shift_id: challenge.shift_id || shiftId,
      shift_name: shift.name,

      created_at: timestamp,
      updated_at: timestamp,
    };

    // Atomically enforce one check-in per employee and work date, including concurrent submissions.
    const result = await attendanceRef.transaction(
      (current) => {
        if (current !== null) return;
        return payload;
      }
    );

    if (!result.committed) {
      await cleanupUploadedPhoto(uploadedPhoto);

      return reject(
        "Karyawan sudah check-in di tanggal tersebut."
      );
    }

    row = {
      work_date: workDate,
      employee_id: employeeId,
      ...result.snapshot.val(),
    };
  } else {
    const patch = {
      check_out: time,
      check_out_photo: photoPayload,
      check_out_location: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      },
      updated_at: nowIso(),
    };

    if (notes !== undefined) {
      patch.notes = notes || null;
    }

    const result = await attendanceRef.transaction(
      (current) => {
        // Firebase memanggil update function dengan cache lokal lebih dulu.
        // Saat cache kosong, current bernilai null meski data ada di server.
        // Kembalikan null (bukan undefined) agar transaksi melakukan sinkronisasi
        // ke server dan dipanggil ulang dengan data terbaru, bukan langsung abort.
        if (current === null) {
          return null;
        }

        if (!current.check_in || current.check_out) {
          return;
        }

        if (time < current.check_in) {
          return;
        }

        return {
          ...current,
          ...patch,
        };
      },
      undefined,
      false
    );

    const savedRow =
      result.snapshot && result.snapshot.val
        ? result.snapshot.val()
        : null;

    if (!result.committed || !savedRow?.check_out) {
      await cleanupUploadedPhoto(uploadedPhoto);

      const latest = (
        await attendanceRef.once("value")
      ).val();

      if (!latest?.check_in) {
        return reject(
          "Belum ada absensi check-in di tanggal tersebut."
        );
      }

      if (latest?.check_out) {
        return reject("Karyawan sudah check-out.");
      }

      return reject(
        "Check-out tidak dapat disimpan. Muat ulang status absensi."
      );
    }

    row = {
      work_date: workDate,
      employee_id: employeeId,
      ...savedRow,
    };
  }

  const uniqueReasons = [...new Set(reasons)];
  const finalResult = uniqueReasons.length
    ? "FLAGGED"
    : "ACCEPTED";

  try {
    await securityService.writeAudit({
      nonce,
      employeeId,
      employeeName: employee.name,
      action,
      workDate,
      result: finalResult,
      reasons: uniqueReasons,
      checks,
      shiftId: challenge.shift_id || shiftId || null,
      ip,
      userAgent,
    });
  } catch (error) {
    console.error(
      "Absensi tersimpan tetapi audit gagal ditulis:",
      error.message
    );
  }

  return {
    result: finalResult,
    reasons: uniqueReasons,
    attendance: row,
  };
}

async function reviewAttendance({
  workDate,
  employeeId,
  nonce,
  decision,
  notes,
  reviewedBy,
}) {
  return securityService.reviewAudit({
    workDate,
    employeeId,
    nonce,
    decision,
    notes,
    reviewedBy,
  });
}

module.exports = {
  listAttendance,
  listEmployeeAttendance,
  getAttendance,
  checkIn,
  checkOut,
  updateAttendance,
  deleteAttendance,
  getTodayAttendance,
  submitLeave,
  markAbsent,
  startAttendance,
  submitAttendance,
  reviewAttendance,
};
