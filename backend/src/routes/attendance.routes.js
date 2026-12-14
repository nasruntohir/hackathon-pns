const router = require("express").Router();

const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/attendance.controller");

const {
  authenticate,
  allowRoles,
} = require("../middleware/auth.middleware");

// Semua endpoint absensi wajib memiliki token JWT.
router.use(authenticate);

// ==========================================
// EMPLOYEE
// ==========================================

// Karyawan hanya boleh melakukan check-in dan check-out
router.post(
  "/check-in",
  allowRoles("employee"),
  asyncHandler(controller.checkIn)
);

router.post(
  "/check-out",
  allowRoles("employee"),
  asyncHandler(controller.checkOut)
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

// ==========================================
// MANAGER
// ==========================================

// Manager dapat melihat seluruh data absensi
router.get(
  "/",
  allowRoles("manager"),
  asyncHandler(controller.list)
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
