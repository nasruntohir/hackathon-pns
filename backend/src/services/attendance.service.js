const crypto = require("crypto");

const db = require("../config/firebase");
const bucket = db.bucket;
const AppError = require("../utils/AppError");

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

// ==========================================
// VALIDATE AND UPLOAD SELFIE
// ==========================================

async function uploadAttendancePhoto(photoBase64, employeeId, workDate) {
  const match = String(photoBase64 || "").match(
    /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/
  );

  if (!match) {
    throw new AppError(
      "Format foto tidak valid. Gunakan JPEG, PNG, atau WEBP.",
      400,
      "INVALID_PHOTO"
    );
  }

  const imageType = match[1] === "jpg" ? "jpeg" : match[1];
  const imageBuffer = Buffer.from(match[2], "base64");

  if (!imageBuffer.length) {
    throw new AppError("Foto kosong", 400, "EMPTY_PHOTO");
  }

  const maxSize = 5 * 1024 * 1024;

  if (imageBuffer.length > maxSize) {
    throw new AppError(
      "Ukuran foto maksimal 5 MB",
      413,
      "PHOTO_TOO_LARGE"
    );
  }

  if (!bucket) {
    return {
      file: null,
      photoUrl: String(photoBase64),
      photoPath: null,
      photoSize: imageBuffer.length,
      photoContentType: `image/${imageType}`,
    };
  }

  const extension = imageType === "jpeg" ? "jpg" : imageType;
  const fileName = `${PHOTO_FOLDER}/${workDate}/${employeeId}/${crypto.randomUUID()}.${extension}`;
  const file = bucket.file(fileName);
  const downloadToken = crypto.randomUUID();

  await file.save(imageBuffer, {
    resumable: false,
    metadata: {
      contentType: `image/${imageType}`,
      metadata: {
        firebaseStorageDownloadTokens: downloadToken,
        employeeId,
        workDate,
      },
    },
  });

  const photoUrl =
    `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/` +
    `${encodeURIComponent(fileName)}?alt=media&token=${downloadToken}`;

  return {
    file,
    photoUrl,
    photoPath: fileName,
    photoSize: imageBuffer.length,
    photoContentType: `image/${imageType}`,
  };
}

// ==========================================
// LIST ATTENDANCE
// ==========================================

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

  return {
    work_date: workDate,
    employee_id: employeeId,
    ...snapshot.val(),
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

  if (!shiftId) {
    throw new AppError("Pilih shift sebelum melakukan absensi", 400, "SHIFT_REQUIRED");
  }

  const shiftSnapshot = await db.ref(`${TEMPLATES_PATH}/${shiftId}`).once("value");
  if (!shiftSnapshot.exists()) {
    throw new AppError("Shift tidak ditemukan", 404, "SHIFT_NOT_FOUND");
  }

  const shift = shiftSnapshot.val();
  if (shift.is_active === false) {
    throw new AppError("Shift sudah dinonaktifkan manager", 403, "SHIFT_INACTIVE");
  }

  const dayKey = todayDayKey();
  if (shift.days && shift.days[dayKey] !== true) {
    throw new AppError("Shift ini tidak aktif pada hari ini", 403, "SHIFT_NOT_AVAILABLE_TODAY");
  }

  const shiftStart = timeToMinutes(shift.start_time);
  const nowMinutes = timeToMinutes(time);
  if (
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
  if (attendance.photo?.path && bucket) {
    try {
      await bucket.file(attendance.photo.path).delete();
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

  return {
    work_date: date,
    employee_id: employeeId,
    ...snapshot.val(),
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

module.exports = {
  listAttendance,
  getAttendance,
  checkIn,
  checkOut,
  updateAttendance,
  deleteAttendance,
  getTodayAttendance,
  submitLeave,
  markAbsent,
};
