const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const requireMember = require("../middlewares/auth.middleware");
const controller = require("../controllers/order.controller");

router.get("/all", asyncHandler(controller.listAll));
router.post("/", requireMember, asyncHandler(controller.create));
router.get("/", requireMember, asyncHandler(controller.listMine));
router.get("/:id", requireMember, asyncHandler(controller.detail));
router.patch("/:id/status", asyncHandler(controller.updateStatus));
router.patch("/:id/cancel", requireMember, asyncHandler(controller.cancel));

module.exports = router;
