
const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/employee-auth.controller");

router.post("/manager/login", asyncHandler(controller.managerLogin));
router.post("/employee/login", asyncHandler(controller.employeeLogin));

module.exports = router;
