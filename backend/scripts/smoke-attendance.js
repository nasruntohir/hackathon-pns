const jwt = require("jsonwebtoken");
const app = require("../src/app");
const db = require("../src/config/firebase");
const { createEmployee } = require("../src/services/employee.service");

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

function emailKey(email) {
  return Buffer.from(String(email).toLowerCase()).toString("base64url");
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

  const stamp = Date.now();
  const smokePassword = `Smoke-${stamp}-A1`;
  const smokeEmployeeEmail = `smoke-employee-${stamp}@birona.test`;
  const smokeMemberEmail = `smoke-member-${stamp}@birona.test`;
  const smokeMemberPhone = `0899${String(stamp).slice(-8)}`;

  let tempEmployeeId = null;
  let tempMember = null;
  let pendingChallengeId = null;

  try {
    const health = await call("/api/health");
    check("health endpoint", health.status === 200);

    const managerLogin = await call("/api/auth/manager/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: process.env.MANAGER_EMAIL,
        password: process.env.MANAGER_PASSWORD,
      }),
    });

    const managerData = managerLogin.body?.data;
    const managerToken = managerData?.token;

    check(
      "manager login without OTP",
      managerLogin.status === 200 &&
        Boolean(managerToken) &&
        managerData?.otp_required !== true &&
        !managerData?.challenge_id &&
        managerData?.user?.role === "manager",
      managerLogin.body?.message || `status ${managerLogin.status}`
    );

    if (!managerToken) return;

    const tempEmployee = await createEmployee({
      name: "Smoke Employee",
      email: smokeEmployeeEmail,
      password: smokePassword,
      position: "Smoke Test",
      phone: null,
    });
    tempEmployeeId = tempEmployee.id;

    const employeeLogin = await call("/api/auth/employee/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: smokeEmployeeEmail,
        password: smokePassword,
      }),
    });

    const employeeLoginData = employeeLogin.body?.data;

    check(
      "employee login without OTP",
      employeeLogin.status === 200 &&
        Boolean(employeeLoginData?.token) &&
        employeeLoginData?.otp_required !== true &&
        !employeeLoginData?.challenge_id &&
        employeeLoginData?.user?.role === "employee",
      employeeLogin.body?.message || `status ${employeeLogin.status}`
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

    const memberRegister = await call("/api/auth/member/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Smoke Member",
        email: smokeMemberEmail,
        phone: smokeMemberPhone,
        password: smokePassword,
      }),
    });
    const registerData = memberRegister.body?.data;
    pendingChallengeId = registerData?.challenge_id || null;

    check(
      "member registration requests email OTP",
      memberRegister.status === 200 &&
        registerData?.otp_required === true &&
        Boolean(registerData?.challenge_id) &&
        Boolean(registerData?.email_masked) &&
        !registerData?.token,
      memberRegister.body?.message || `status ${memberRegister.status}`
    );
    check(
      "dev OTP code available for smoke test",
      /^\d{6}$/.test(String(registerData?.dev_code || ""))
    );

    if (!registerData?.challenge_id || !registerData?.dev_code) return;

    const resend = await call("/api/auth/otp/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge_id: registerData.challenge_id,
      }),
    });
    check(
      "registration OTP resend cooldown enforced",
      resend.status === 429 && resend.body?.code === "OTP_RESEND_COOLDOWN"
    );

    const wrongCode =
      registerData.dev_code === "000000" ? "111111" : "000000";

    const wrongOtp = await call("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge_id: registerData.challenge_id,
        code: wrongCode,
      }),
    });
    check(
      "wrong registration OTP rejected",
      wrongOtp.status === 401 && wrongOtp.body?.code === "INVALID_OTP"
    );

    const verify = await call("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge_id: registerData.challenge_id,
        code: registerData.dev_code,
      }),
    });

    const verifiedData = verify.body?.data;
    const memberToken = verifiedData?.token;
    tempMember = verifiedData?.member || null;

    check(
      "member registration OTP verified",
      verify.status === 200 &&
        Boolean(memberToken) &&
        Boolean(tempMember?.id) &&
        tempMember?.email === smokeMemberEmail,
      verify.body?.message || `status ${verify.status}`
    );

    if (memberToken) pendingChallengeId = null;
    if (!memberToken) return;

    const replay = await call("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge_id: registerData.challenge_id,
        code: registerData.dev_code,
      }),
    });
    check(
      "registration OTP is single use",
      replay.status === 401 && replay.body?.code === "OTP_EXPIRED"
    );

    const duplicateRegister = await call("/api/auth/member/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Smoke Member",
        email: smokeMemberEmail,
        phone: smokeMemberPhone,
        password: smokePassword,
      }),
    });
    check(
      "duplicate registration rejected before OTP",
      duplicateRegister.status === 409 &&
        duplicateRegister.body?.code === "DUPLICATE_MEMBER"
    );

    const wrongMemberLogin = await call("/api/auth/member/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: smokeMemberEmail,
        password: "wrong-password",
      }),
    });

    check(
      "wrong member password rejected without OTP",
      wrongMemberLogin.status === 401 &&
        wrongMemberLogin.body?.code === "INVALID_CREDENTIALS" &&
        !wrongMemberLogin.body?.data?.challenge_id
    );

    const memberLogin = await call("/api/auth/member/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: smokeMemberEmail,
        password: smokePassword,
      }),
    });

    const memberLoginData = memberLogin.body?.data;

    check(
      "member login without OTP",
      memberLogin.status === 200 &&
        Boolean(memberLoginData?.token) &&
        memberLoginData?.member?.email === smokeMemberEmail &&
        memberLoginData?.otp_required !== true &&
        !memberLoginData?.challenge_id,
      memberLogin.body?.message || `status ${memberLogin.status}`
    );

    const memberMe = await call("/api/member/me", {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${memberLoginData?.token || memberToken}`,
      },
    });
    check(
      "member token can access member profile",
      memberMe.status === 200 && memberMe.body?.data?.email === smokeMemberEmail
    );
  } finally {
    if (pendingChallengeId) {
      await db
        .ref(`registrationChallenges/${pendingChallengeId}`)
        .remove()
        .catch(() => {});
    }

    if (tempEmployeeId) {
      await db
        .ref(`employees/${tempEmployeeId}`)
        .remove()
        .catch(() => {});
    }

    if (tempMember) {
      await Promise.all([
        db.ref(`members/${tempMember.id}`).remove().catch(() => {}),
        db.ref(`memberEmails/${emailKey(smokeMemberEmail)}`).remove().catch(() => {}),
        db.ref(`memberPhones/${smokeMemberPhone}`).remove().catch(() => {}),
      ]);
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
