const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/employee-auth.controller");
const {
  loginLimiter,
  otpVerifyLimiter,
  otpResendLimiter,
} = require("../middleware/rateLimit.middleware");

router.post("/manager/login", loginLimiter, asyncHandler(controller.managerLogin));
router.post("/employee/login", loginLimiter, asyncHandler(controller.employeeLogin));
router.post("/otp/verify", otpVerifyLimiter, asyncHandler(controller.verifyOtp));
router.post("/otp/resend", otpResendLimiter, asyncHandler(controller.resendOtp));

module.exports = router;
