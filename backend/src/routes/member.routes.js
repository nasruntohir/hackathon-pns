
const router = require("express").Router();

const asyncHandler = require("../utils/asyncHandler");
const { authenticate, allowRoles } = require("../middleware/auth.middleware");
const controller = require("../controllers/member.controller");

// Semua endpoint hanya bisa diakses oleh akun member.
router.use(authenticate, allowRoles("member"));

router.get("/me", asyncHandler(controller.me));
router.patch("/profile", asyncHandler(controller.updateProfile));
router.post("/profile/password", asyncHandler(controller.changePassword));

router.post("/scan", asyncHandler(controller.scan));
router.post("/points/claim", asyncHandler(controller.claim));
router.get("/points/history", asyncHandler(controller.history));

router.get("/vouchers/catalog", asyncHandler(controller.catalog));
router.post("/vouchers/redeem", asyncHandler(controller.redeemVoucher));
router.get("/vouchers", asyncHandler(controller.myVouchers));

module.exports = router;
