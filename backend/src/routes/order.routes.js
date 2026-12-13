
const router = require("express").Router();

const asyncHandler = require("../utils/asyncHandler");
const { authenticate, allowRoles } = require("../middleware/auth.middleware");
const controller = require("../controllers/order.controller");

// Manager dan karyawan dapat melihat seluruh pesanan.
router.get(
  "/all",
  authenticate,
  allowRoles("manager", "employee"),
  asyncHandler(controller.listAll)
);

// Member membuat pesanan.
router.post(
  "/",
  authenticate,
  allowRoles("member"),
  asyncHandler(controller.create)
);

// Member melihat pesanan miliknya.
router.get(
  "/",
  authenticate,
  allowRoles("member"),
  asyncHandler(controller.listMine)
);

// Member melihat detail pesanan miliknya.
router.get(
  "/:id",
  authenticate,
  allowRoles("member"),
  asyncHandler(controller.detail)
);

// Manager dan karyawan mengubah status pesanan.
router.patch(
  "/:id/status",
  authenticate,
  allowRoles("manager", "employee"),
  asyncHandler(controller.updateStatus)
);

// Member membatalkan pesanan miliknya.
router.patch(
  "/:id/cancel",
  authenticate,
  allowRoles("member"),
  asyncHandler(controller.cancel)
);

module.exports = router;
