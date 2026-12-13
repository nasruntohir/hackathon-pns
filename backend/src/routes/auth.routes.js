const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/auth.controller");

router.post("/member/register", asyncHandler(controller.register));
router.post("/member/login", asyncHandler(controller.login));

module.exports = router;
