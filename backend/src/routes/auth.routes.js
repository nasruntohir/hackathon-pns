const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/auth.controller");
const {
  loginLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  otpResendLimiter,
} = require("../middleware/rateLimit.middleware");

router.post(
  "/member/register",
  otpRequestLimiter,
  asyncHandler(controller.register)
);
router.post("/member/login", loginLimiter, asyncHandler(controller.login));
router.post("/otp/verify", otpVerifyLimiter, asyncHandler(controller.verifyOtp));
router.post("/otp/resend", otpResendLimiter, asyncHandler(controller.resendOtp));

module.exports = router;
