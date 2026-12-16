const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/employee-auth.controller");
const { loginLimiter } = require("../middleware/rateLimit.middleware");

router.post("/manager/login", loginLimiter, asyncHandler(controller.managerLogin));
router.post("/employee/login", loginLimiter, asyncHandler(controller.employeeLogin));

module.exports = router;
