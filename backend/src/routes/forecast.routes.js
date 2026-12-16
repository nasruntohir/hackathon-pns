const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/forecast.controller");
const {
  authenticate,
  allowRoles,
} = require("../middleware/auth.middleware");

router.use(authenticate, allowRoles("manager"));

router.post("/", asyncHandler(controller.calculate));

module.exports = router;
