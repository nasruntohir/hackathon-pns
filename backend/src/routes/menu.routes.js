const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, allowRoles } = require("../middleware/auth.middleware");
const controller = require("../controllers/menu.controller");

// Daftar menu boleh dibaca siapa saja (halaman member butuh ini).
router.get("/", asyncHandler(controller.list));
router.get("/:id", asyncHandler(controller.detail));

// Karyawan dan manager mengelola katalog menu.
router.post(
  "/",
  authenticate,
  allowRoles("manager", "employee"),
  asyncHandler(controller.create)
);
router.patch(
  "/:id",
  authenticate,
  allowRoles("manager", "employee"),
  asyncHandler(controller.update)
);
router.delete(
  "/:id",
  authenticate,
  allowRoles("manager"),
  asyncHandler(controller.remove)
);

module.exports = router;
