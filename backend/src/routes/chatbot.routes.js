const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/chatbot.controller");

router.post("/claims", asyncHandler(controller.claim));

module.exports = router;
