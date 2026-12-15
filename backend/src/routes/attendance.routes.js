const router = require("express").Router();

const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/attendance.controller");
const deviceController = require("../controllers/device.controller");

const {
  authenticate,
  allowRoles,
} = require("../middleware/auth.middleware");
const {
  attendanceLimiter,
} = require("../middleware/rateLimit.middleware");

// Semua endpoint absensi wajib memiliki token JWT.
router.use(authenticate);

// ==========================================
// EMPLOYEE
// ==========================================

// Alur absensi baru: mulai sesi -> passkey -> submit.
router.post(
  "/start",
  allowRoles("employee"),
  attendanceLimiter,
  asyncHandler(controller.start)
);

router.post(
  "/submit",
  allowRoles("employee"),
  attendanceLimiter,
  asyncHandler(controller.submit)
);

router.get(
  "/today",
  allowRoles("employee"),
  asyncHandler(controller.today)
);

router.post(
  "/leave",
  allowRoles("employee"),
  asyncHandler(controller.submitLeave)
);

// Endpoint lama dinonaktifkan agar tidak menjadi bypass anti-fraud.
router.post(
  "/check-in",
  allowRoles("employee"),
  controller.legacyDisabled
);

router.post(
  "/check-out",
  allowRoles("employee"),
  controller.legacyDisabled
);

// ==========================================
// MANAGER: DEVICE APPROVAL
// ==========================================

router.get(
  "/devices",
  allowRoles("manager"),
  asyncHandler(deviceController.list)
);

router.post(
  "/devices/:employeeId/approve",
  allowRoles("manager"),
  asyncHandler(deviceController.approve)
);

router.post(
  "/devices/:employeeId/revoke",
  allowRoles("manager"),
  asyncHandler(deviceController.revoke)
);

// ==========================================
// MANAGER
// ==========================================

// Manager dapat melihat seluruh data absensi
router.get(
  "/",
  allowRoles("manager"),
  asyncHandler(controller.list)
);

router.post(
  "/:date/:employeeId/review",
  allowRoles("manager"),
  asyncHandler(controller.review)
);

router.get(
  "/:date/:employeeId",
  allowRoles("manager"),
  asyncHandler(controller.detail)
);

// Manager dapat mengubah dan menghapus data absensi
router.patch(
  "/:date/:employeeId",
  allowRoles("manager"),
  asyncHandler(controller.update)
);

router.delete(
  "/:date/:employeeId",
  allowRoles("manager"),
  asyncHandler(controller.remove)
);

router.post(
  "/absent",
  allowRoles("manager"),
  asyncHandler(controller.markAbsent)
);

module.exports = router;
