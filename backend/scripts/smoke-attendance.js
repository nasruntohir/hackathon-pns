const jwt = require("jsonwebtoken");
const app = require("../src/app");

const failures = [];

function check(label, condition, detail = "") {
  if (condition) {
    console.log(`PASS ${label}`);
    return;
  }

  failures.push(label);
  console.error(`FAIL ${label}${detail ? `: ${detail}` : ""}`);
}

function wibDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

async function main() {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));

  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  async function call(pathname, options = {}) {
    const response = await fetch(`${base}${pathname}`, options);
    const body = await response.json().catch(() => ({}));
    return { status: response.status, body };
  }

  try {
    const health = await call("/api/health");
    check("health endpoint", health.status === 200);

    const login = await call("/api/auth/manager/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: process.env.MANAGER_EMAIL,
        password: process.env.MANAGER_PASSWORD,
      }),
    });

    const managerToken = login.body?.data?.token;
    check("manager login", login.status === 200 && Boolean(managerToken));

    if (!managerToken) return;

    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${managerToken}`,
    };

    const employees = await call("/api/employees", { headers });
    const activeEmployees = Array.isArray(employees.body?.data)
      ? employees.body.data.filter((employee) => employee.is_active !== false)
      : [];

    check("manager can list employees", employees.status === 200);
    check("active employee available", activeEmployees.length > 0);

    const employeeId = activeEmployees[0]?.id;
    if (!employeeId) return;

    const employeeToken = jwt.sign(
      {
        sub: String(employeeId),
        employee_id: String(employeeId),
        role: "employee",
      },
      process.env.JWT_SECRET,
      { expiresIn: "5m" }
    );

    const employeeHeaders = {
      Accept: "application/json",
      Authorization: `Bearer ${employeeToken}`,
    };

    const deviceStatus = await call("/api/auth/device/status", {
      headers: employeeHeaders,
    });
    check("employee device status", deviceStatus.status === 200);

    const invalidAction = await call("/api/attendance/start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...employeeHeaders,
      },
      body: JSON.stringify({ action: "invalid" }),
    });
    check(
      "invalid attendance action rejected",
      invalidAction.status === 400 &&
        invalidAction.body?.code === "INVALID_ATTENDANCE_ACTION"
    );

    const legacy = await call("/api/attendance/check-in", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...employeeHeaders,
      },
      body: JSON.stringify({}),
    });
    check(
      "legacy check-in disabled",
      legacy.status === 410 &&
        legacy.body?.code === "LEGACY_ATTENDANCE_DISABLED"
    );

    const devices = await call("/api/attendance/devices", { headers });
    check("manager device list", devices.status === 200);

    const today = wibDate();
    const attendance = await call(
      `/api/attendance?date=${encodeURIComponent(today)}`,
      { headers }
    );
    check("manager attendance list", attendance.status === 200);

    const missingReview = await call(
      `/api/attendance/${encodeURIComponent(today)}/${encodeURIComponent(
        employeeId
      )}/review`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify({
          nonce: "smoke-test-missing-audit",
          decision: "accepted",
        }),
      }
    );
    check(
      "missing audit review returns 404",
      missingReview.status === 404 &&
        missingReview.body?.code === "AUDIT_NOT_FOUND"
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main()
  .then(() => {
    if (failures.length) {
      console.error(`\n${failures.length} smoke test gagal.`);
      process.exit(1);
    }

    console.log("\nSemua smoke test attendance lolos.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("SMOKE TEST ERROR:", error.message);
    process.exit(1);
  });
