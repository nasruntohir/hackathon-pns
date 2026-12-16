const jwt = require("jsonwebtoken");
const app = require("../src/app");
const db = require("../src/config/firebase");

process.env.OTP_DEV_MODE = "true";
process.env.OTP_DEV_SHOW_CODE = "true";
process.env.SMTP_HOST = "";
process.env.SMTP_FROM = "";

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

  let pendingChallengeId = null;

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

    const loginData = login.body?.data;
    pendingChallengeId = loginData?.challenge_id || null;

    check(
      "manager login requests OTP",
      login.status === 200 &&
        loginData?.otp_required === true &&
        Boolean(loginData?.challenge_id) &&
        !loginData?.token,
      login.body?.message || `status ${login.status}`
    );
    check(
      "dev OTP code available for smoke test",
      /^\d{6}$/.test(String(loginData?.dev_code || ""))
    );

    if (!loginData?.challenge_id || !loginData?.dev_code) return;

    const resend = await call("/api/auth/otp/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge_id: loginData.challenge_id,
      }),
    });
    check(
      "OTP resend cooldown enforced",
      resend.status === 429 &&
        resend.body?.code === "OTP_RESEND_COOLDOWN"
    );

    const wrongCode =
      loginData.dev_code === "000000" ? "111111" : "000000";

    const wrongOtp = await call("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge_id: loginData.challenge_id,
        code: wrongCode,
      }),
    });
    check(
      "wrong OTP rejected",
      wrongOtp.status === 401 && wrongOtp.body?.code === "INVALID_OTP"
    );

    const verify = await call("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge_id: loginData.challenge_id,
        code: loginData.dev_code,
      }),
    });

    const managerToken = verify.body?.data?.token;
    check(
      "manager OTP verified",
      verify.status === 200 && Boolean(managerToken),
      verify.body?.message || `status ${verify.status}`
    );

    if (managerToken) pendingChallengeId = null;
    if (!managerToken) return;

    const replay = await call("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge_id: loginData.challenge_id,
        code: loginData.dev_code,
      }),
    });
    check(
      "OTP is single use",
      replay.status === 401 && replay.body?.code === "OTP_EXPIRED"
    );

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

    const invalidHistory = await call(
      "/api/attendance/history?month=not-a-month",
      { headers: employeeHeaders }
    );
    check(
      "invalid attendance history month rejected",
      invalidHistory.status === 400
    );

    const history = await call(
      `/api/attendance/history?month=${encodeURIComponent(wibDate().slice(0, 7))}`,
      { headers: employeeHeaders }
    );
    const historyRows = history.body?.data;
    check(
      "employee monthly attendance history",
      history.status === 200 && Array.isArray(historyRows)
    );
    check(
      "employee history excludes sensitive fields",
      Array.isArray(historyRows) &&
        historyRows.every(
          (row) =>
            !("employee_id" in row) &&
            !("photo" in row) &&
            !("location" in row) &&
            !("security" in row) &&
            !("security_actions" in row)
        )
    );

    const removedDeviceApi = await call("/api/auth/device/status", {
      headers: employeeHeaders,
    });
    check("passkey device API removed", removedDeviceApi.status === 404);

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
    if (pendingChallengeId) {
      await db
        .ref(`loginChallenges/${pendingChallengeId}`)
        .remove()
        .catch(() => {});
    }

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
