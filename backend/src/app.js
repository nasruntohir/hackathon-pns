require("dotenv").config();

const express = require("express");
const cors = require("cors");
const firebaseDb = require("./config/firebase");
const authRoutes = require("./routes/auth.routes");
const memberRoutes = require("./routes/member.routes");
const chatbotRoutes = require("./routes/chatbot.routes");
const shiftRoutes = require("./routes/shift.routes");
const employeeRoutes = require("./routes/employee.routes");
const attendanceRoutes = require("./routes/attendance.routes");
const menuRoutes = require("./routes/menu.routes");
const orderRoutes = require("./routes/order.routes");
const { fail } = require("./utils/response");

const app = express();

const allowedOrigins = String(
  process.env.CORS_ORIGIN || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({ success: true, message: "Welcome to OrderFit API" });
});

app.get("/api/test-firebase", async (req, res) => {
  try {
    const snapshot = await firebaseDb
      .ref("connection_test")
      .once("value");

    res.json({
      success: true,
      message: "Firebase OrderFit berhasil terhubung!",
      data: snapshot.val(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Koneksi Firebase gagal",
      error: error.message,
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/member", memberRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/shifts", shiftRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/menus", menuRoutes);
app.use("/api/orders", orderRoutes);

app.use((req, res) => fail(res, "Endpoint tidak ditemukan", 404));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  console.error(error);

  return fail(
    res,
    error.message || "Terjadi kesalahan server",
    error.status || 500,
    error.code || null
  );
});

module.exports = app;
