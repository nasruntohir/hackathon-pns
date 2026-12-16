const router = require("express").Router();

const asyncHandler = require("../utils/asyncHandler");
const { authenticate, allowRoles } = require("../middleware/auth.middleware");
const controller = require("../controllers/finance.controller");

// Laporan keuangan hanya untuk manager.
router.use(authenticate, allowRoles("manager"));

router.get("/daily", asyncHandler(controller.daily));
router.get("/entries", asyncHandler(controller.entries));

module.exports = router;
