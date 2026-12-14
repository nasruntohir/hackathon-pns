const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/shift.controller");
const {
  authenticate,
  allowRoles,
} = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/templates", asyncHandler(controller.listTemplates));
router.post("/templates", allowRoles("manager"), asyncHandler(controller.createTemplate));
router.patch("/templates/:id", allowRoles("manager"), asyncHandler(controller.updateTemplate));
router.delete("/templates/:id", allowRoles("manager"), asyncHandler(controller.deleteTemplate));

router.get("/", asyncHandler(controller.listSchedules));
router.post("/", allowRoles("manager"), asyncHandler(controller.createSchedule));
router.patch("/:date/:employeeId", allowRoles("manager"), asyncHandler(controller.updateSchedule));
router.delete("/:date/:employeeId", allowRoles("manager"), asyncHandler(controller.deleteSchedule));

module.exports = router;
