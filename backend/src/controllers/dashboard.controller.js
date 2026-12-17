const db = require("../config/firebase");
const { ok } = require("../utils/response");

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

function entries(value) {
  return Object.entries(value || {}).map(([id, item]) => ({ id, ...item }));
}

function formatTime(value) {
  const text = String(value || "");
  return text.includes(":") ? text.slice(0, 5).replace(":", ".") : text;
}

function statusLabel(status) {
  if (status === "late") return "Terlambat";
  if (status === "present") return "Hadir";
  if (status === "leave") return "Izin";
  return "Belum hadir";
}

function maskName(name) {
  const words = String(name || "Karyawan")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length <= 1) return words[0] || "Karyawan";

  return `${words[0]} ${words[1][0]}.`;
}

function initials(name) {
  return (
    String(name || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0] || "")
      .join("")
      .toUpperCase() || "?"
  );
}

async function summary(req, res) {
  const date = todayWIB();

  const [employeesSnapshot, attendanceSnapshot, schedulesSnapshot, templatesSnapshot, inventorySnapshot, sopsSnapshot] =
    await Promise.all([
      db.ref("employees").once("value"),
      db.ref(`attendance/${date}`).once("value"),
      db.ref(`shiftSchedules/${date}`).once("value"),
      db.ref("shiftTemplates").once("value"),
      db.ref("inventory").once("value"),
      db.ref("sops").once("value"),
    ]);

  const employees = entries(employeesSnapshot.val()).filter(
    (employee) => employee.is_active !== false
  );

  const attendanceByEmployee = attendanceSnapshot.val() || {};
  const presentRows = Object.entries(attendanceByEmployee).map(([employeeId, item]) => ({
    employee_id: employeeId,
    ...item,
  }));

  const attendance = employees
    .map((employee) => {
      const row = attendanceByEmployee[employee.id];
      return {
        name: employee.name || "Karyawan",
        role: employee.position || "Karyawan",
        time: row?.check_in ? formatTime(row.check_in) : "-",
        status: row ? statusLabel(row.status) : "Belum hadir",
      };
    })
    .sort((a, b) => {
      if (a.status === "Belum hadir" && b.status !== "Belum hadir") return -1;
      if (a.status !== "Belum hadir" && b.status === "Belum hadir") return 1;
      return String(a.time).localeCompare(String(b.time)) || a.name.localeCompare(b.name);
    });

  const schedulesValue = schedulesSnapshot.val() || {};
  const schedules = Object.entries(schedulesValue).map(([employeeId, item]) => ({
    employee_id: employeeId,
    ...item,
  }));

  const dayKey = todayDayKey();
  const templateEntries = entries(templatesSnapshot.val()).filter((template) => {
    if (template.is_active === false) return false;
    if (!template.days) return true;
    return template.days[dayKey] === true;
  });

  const shifts = [];
  if (templateEntries.length) {
    for (const template of templateEntries) {
      const total = schedules.filter(
        (schedule) => schedule.shift_template_id === template.id
      ).length;
      shifts.push({
        label: template.name,
        time: `${formatTime(template.start_time)} – ${formatTime(template.end_time)}`,
        total: `${total} Karyawan`,
      });
    }
  }

  const inventory = entries(inventorySnapshot.val())
    .filter((item) => item.is_active !== false)
    .map((item) => ({
      name: item.name,
      current: Number(item.quantity ?? item.current ?? 0),
      minimum: Number(item.minimum ?? 0),
      unit: item.unit || "pcs",
    }))
    .filter((item) => item.minimum > 0 && item.current <= item.minimum)
    .sort((a, b) => a.name.localeCompare(b.name));

  const presentCount = presentRows.filter((row) =>
    row.status === "present" || row.status === "late"
  ).length;
  const lateCount = presentRows.filter((row) => row.status === "late").length;
  const absentCount = Math.max(employees.length - presentCount, 0);
  const percentage = employees.length
    ? Math.round((presentCount / employees.length) * 100)
    : 0;

  const activities = [];

  for (const row of presentRows
    .sort((a, b) => String(b.updated_at || b.created_at || "").localeCompare(String(a.updated_at || a.created_at || "")))
    .slice(0, 2)) {
    activities.push({
      title: row.status === "late" ? "Keterlambatan karyawan" : "Absensi karyawan",
      description: `${row.employee_name || "Karyawan"} telah melakukan absensi masuk.`,
      time: row.check_in ? `${formatTime(row.check_in)} WIB` : "Hari ini",
      dot: row.status === "late" ? "bg-amber-400" : "bg-[#4128c8]",
    });
  }

  const sops = entries(sopsSnapshot.val())
    .filter((item) => item.is_active !== false)
    .sort((a, b) => String(b.updated_at || b.created_at || "").localeCompare(String(a.updated_at || a.created_at || "")));

  if (sops[0]) {
    activities.push({
      title: "Pembaruan SOP",
      description: `${sops[0].title || "SOP"} telah diperbarui.`,
      time: sops[0].updated_at
        ? new Date(sops[0].updated_at).toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Jakarta",
          }) + " WIB"
        : "Hari ini",
      dot: "bg-green-500",
    });
  }

  return ok(res, {
    date,
    stats: {
      totalEmployees: employees.length,
      presentToday: presentCount,
      lateToday: lateCount,
      absentToday: absentCount,
      presentPercentage: percentage,
      lowStock: inventory.length,
    },
    shifts,
    attendance,
    stock: inventory,
    activities: activities.slice(0, 3),
  });
}

async function publicSummary(req, res) {
  const date = todayWIB();

  const [employeesSnapshot, attendanceSnapshot, inventorySnapshot, sopsSnapshot] =
    await Promise.all([
      db.ref("employees").once("value"),
      db.ref(`attendance/${date}`).once("value"),
      db.ref("inventory").once("value"),
      db.ref("sops").once("value"),
    ]);

  const employees = entries(employeesSnapshot.val()).filter(
    (employee) => employee.is_active !== false
  );
  const employeeById = Object.fromEntries(
    employees.map((employee) => [employee.id, employee])
  );

  const attendanceRows = Object.entries(attendanceSnapshot.val() || {}).map(
    ([employeeId, item]) => {
      const employee = employeeById[employeeId] || {};
      return {
        employee_id: employeeId,
        name: item.employee_name || employee.name || "Karyawan",
        role: employee.position || "Karyawan",
        ...item,
      };
    }
  );

  const presentRows = attendanceRows.filter(
    (row) => row.status === "present" || row.status === "late"
  );
  const lateCount = attendanceRows.filter((row) => row.status === "late").length;

  const checkins = attendanceRows
    .filter((row) => row.check_in)
    .sort((a, b) =>
      String(b.updated_at || b.created_at || b.check_in || "").localeCompare(
        String(a.updated_at || a.created_at || a.check_in || "")
      )
    )
    .slice(0, 3)
    .map((row) => ({
      name: maskName(row.name),
      role: row.role,
      time: formatTime(row.check_in),
      status:
        row.status === "late" ? "late" : row.status === "leave" ? "leave" : "present",
    }));

  const inventoryAll = entries(inventorySnapshot.val())
    .filter((item) => item.is_active !== false)
    .map((item) => {
      const current = Number(item.quantity ?? item.current ?? 0);
      const minimum = Number(item.minimum ?? 0);
      return {
        name: item.name || "Barang",
        current,
        minimum,
        unit: item.unit || "pcs",
        pct: Math.min(
          Math.round((current / Math.max(minimum * 2, 1)) * 100),
          100
        ),
      };
    })
    .sort((a, b) => a.pct - b.pct);

  const lowStock = inventoryAll.filter(
    (item) => item.minimum > 0 && item.current <= item.minimum
  ).length;

  const sops = entries(sopsSnapshot.val())
    .filter((item) => item.is_active !== false)
    .sort((a, b) =>
      String(b.updated_at || b.created_at || "").localeCompare(
        String(a.updated_at || a.created_at || "")
      )
    )
    .slice(0, 3)
    .map((item) => item.title || "SOP");

  return ok(res, {
    date,
    stats: {
      totalEmployees: employees.length,
      presentToday: presentRows.length,
      lateToday: lateCount,
      lowStock,
    },
    checkins,
    stock: inventoryAll.slice(0, 4).map((item) => ({
      name: item.name,
      pct: item.pct,
    })),
    sops,
    employees: {
      total: employees.length,
      initials: employees.slice(0, 4).map((employee) => initials(employee.name)),
    },
  });
}

module.exports = { summary, publicSummary };
