const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
  override: true,
});

const express = require("express");
const cors = require("cors");

const firebaseDb = require("./config/firebase");

const authRoutes = require("./routes/auth.routes");
const employeeAuthRoutes = require("./routes/employee-auth.routes");

const memberRoutes = require("./routes/member.routes");
const chatbotRoutes = require("./routes/chatbot.routes");
const shiftRoutes = require("./routes/shift.routes");
const employeeRoutes = require("./routes/employee.routes");
const attendanceRoutes = require("./routes/attendance.routes");
const menuRoutes = require("./routes/menu.routes");
const orderRoutes = require("./routes/order.routes");
const sopRoutes = require("./routes/sop.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const inventoryRoutes = require("./routes/inventory.routes");
const hppRoutes = require("./routes/hpp.routes");
const forecastRoutes = require("./routes/forecast.routes");
const financeRoutes = require("./routes/finance.routes");

const { fail } = require("./utils/response");

const app = express();

// ==========================================
// CONFIGURATION
// ==========================================

const trustProxyValue = String(
  process.env.TRUST_PROXY || (process.env.RENDER ? "1" : "")
).trim();

if (trustProxyValue) {
  const normalized = trustProxyValue.toLowerCase();
  let trustProxy = trustProxyValue;
  const numeric = Number(trustProxyValue);

  if (["true", "yes", "on"].includes(normalized)) {
    trustProxy = 1;
  } else if (["false", "no", "off"].includes(normalized)) {
    trustProxy = false;
  } else if (Number.isFinite(numeric)) {
    trustProxy = numeric;
  }

  app.set("trust proxy", trustProxy);
}

const allowedOrigins = String(
  process.env.CORS_ORIGIN || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));

// ==========================================
// ROOT
// ==========================================

app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome to BIRONA API",
    application: "BIRONA - Operations Management System",
    status: "running",
  });
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "BIRONA Backend berjalan normal",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// FIREBASE CONNECTION TEST
// ==========================================

app.get("/api/test-firebase", async (req, res) => {
  let timeoutId;

  try {
    const databaseRequest = firebaseDb
      .ref("connection_test")
      .once("value");

    const timeoutRequest = new Promise((resolve, reject) => {
      timeoutId = setTimeout(() => {
        reject(
          new Error("Koneksi Firebase melebihi batas waktu 10 detik")
        );
      }, 10000);
    });

    const snapshot = await Promise.race([
      databaseRequest,
      timeoutRequest,
    ]);

    clearTimeout(timeoutId);

    return res.status(200).json({
      success: true,
      message: "Firebase BIRONA berhasil terhubung!",
      data: snapshot.val(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    clearTimeout(timeoutId);

    console.error("FIREBASE TEST ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Koneksi Firebase gagal",
      error: error.message,
    });
  }
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

app.use("/api/auth", authRoutes);
app.use("/api/auth", employeeAuthRoutes);

// ==========================================
// APPLICATION MODULES
// ==========================================

app.use("/api/member", memberRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/shifts", shiftRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/menus", menuRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/sop", sopRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/hpp", hppRoutes);
app.use("/api/forecast", forecastRoutes);
app.use("/api/finance", financeRoutes);

// ==========================================
// 404 - NOT FOUND
// ==========================================

app.use((req, res) => {
  return fail(res, "Endpoint tidak ditemukan", 404);
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error("GLOBAL ERROR:", error);

  return res.status(error.status || 500).json({
    success: false,
    message: error.message || "Terjadi kesalahan server",
    ...(error.code ? { code: error.code } : {}),
    ...(error.details ? { details: error.details } : {}),
  });
});

module.exports = app;
