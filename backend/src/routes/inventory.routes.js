const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/inventory.controller");
const {
  authenticate,
  allowRoles,
} = require("../middleware/auth.middleware");

router.use(authenticate);

router.get("/", asyncHandler(controller.list));
router.get("/:id", asyncHandler(controller.detail));

router.post(
  "/",
  allowRoles("manager", "employee"),
  asyncHandler(controller.create)
);

router.patch(
  "/:id",
  allowRoles("manager", "employee"),
  asyncHandler(controller.update)
);

router.post(
  "/:id/adjust",
  allowRoles("manager", "employee"),
  asyncHandler(controller.adjust)
);

router.delete(
  "/:id",
  allowRoles("manager"),
  asyncHandler(controller.remove)
);

module.exports = router;
