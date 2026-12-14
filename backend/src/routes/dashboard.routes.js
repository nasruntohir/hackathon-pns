const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/dashboard.controller");
const {
  authenticate,
  allowRoles,
} = require("../middlewares/auth.middleware");

router.use(authenticate, allowRoles("manager"));
router.get("/summary", asyncHandler(controller.summary));

module.exports = router;
