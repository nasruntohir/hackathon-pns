const router = require("express").Router();

const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/device.controller");
const {
  authenticate,
  allowRoles,
} = require("../middleware/auth.middleware");
const {
  deviceRegistrationLimiter,
} = require("../middleware/rateLimit.middleware");

router.use(authenticate, allowRoles("employee"));

router.get("/status", asyncHandler(controller.status));

router.post(
  "/register/options",
  deviceRegistrationLimiter,
  asyncHandler(controller.registrationOptions)
);

router.post(
  "/register/verify",
  deviceRegistrationLimiter,
  asyncHandler(controller.verifyRegistration)
);

module.exports = router;
