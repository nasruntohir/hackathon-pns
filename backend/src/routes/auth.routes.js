const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/auth.controller");
const { loginLimiter } = require("../middleware/rateLimit.middleware");

router.post("/member/register", asyncHandler(controller.register));
router.post("/member/login", loginLimiter, asyncHandler(controller.login));

module.exports = router;
