const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/attendance.controller");

router.get("/", asyncHandler(controller.list));
router.post("/check-in", asyncHandler(controller.checkIn));
router.post("/check-out", asyncHandler(controller.checkOut));
router.get("/:date/:employeeId", asyncHandler(controller.detail));
router.patch("/:date/:employeeId", asyncHandler(controller.update));
router.delete("/:date/:employeeId", asyncHandler(controller.remove));

module.exports = router;
