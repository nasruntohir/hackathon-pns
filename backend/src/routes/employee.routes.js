const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/employee.controller");
const {
  authenticate,
  allowRoles,
} = require("../middlewares/auth.middleware");

router.use(authenticate, allowRoles("manager"));

router.get("/", asyncHandler(controller.list));
router.get("/:id", asyncHandler(controller.detail));
router.post("/", asyncHandler(controller.create));
router.patch("/:id", asyncHandler(controller.update));
router.delete("/:id", asyncHandler(controller.remove));

module.exports = router;
