const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/dashboard.controller");
const {
  authenticate,
  allowRoles,
} = require("../middleware/auth.middleware");

// Ringkasan publik untuk preview dashboard di landing page (tanpa login).
router.get("/public-summary", asyncHandler(controller.publicSummary));

router.use(authenticate, allowRoles("manager"));
router.get("/summary", asyncHandler(controller.summary));

module.exports = router;
