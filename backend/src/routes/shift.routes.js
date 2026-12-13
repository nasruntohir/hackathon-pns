const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/shift.controller");

router.get("/templates", asyncHandler(controller.listTemplates));
router.post("/templates", asyncHandler(controller.createTemplate));
router.patch("/templates/:id", asyncHandler(controller.updateTemplate));
router.delete("/templates/:id", asyncHandler(controller.deleteTemplate));

router.get("/", asyncHandler(controller.listSchedules));
router.post("/", asyncHandler(controller.createSchedule));
router.patch("/:date/:employeeId", asyncHandler(controller.updateSchedule));
router.delete("/:date/:employeeId", asyncHandler(controller.deleteSchedule));

module.exports = router;
