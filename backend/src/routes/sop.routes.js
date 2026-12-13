const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/sop.controller");
const {
  authenticate,
  allowRoles,
} = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", allowRoles("manager", "employee"), asyncHandler(controller.list));
router.post("/", allowRoles("manager"), asyncHandler(controller.create));
router.patch("/:id", allowRoles("manager"), asyncHandler(controller.update));
router.delete("/:id", allowRoles("manager"), asyncHandler(controller.remove));

module.exports = router;
