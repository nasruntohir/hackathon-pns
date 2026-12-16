const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/hpp.controller");
const {
  authenticate,
  allowRoles,
} = require("../middleware/auth.middleware");

router.use(authenticate, allowRoles("manager"));

router.get("/", asyncHandler(controller.summary));
router.get("/recipes", asyncHandler(controller.listRecipes));
router.post("/recipes", asyncHandler(controller.saveRecipe));
router.delete("/recipes/:menuId", asyncHandler(controller.deleteRecipe));

router.get("/operational-costs", asyncHandler(controller.listOperationalCosts));
router.post("/operational-costs", asyncHandler(controller.createOperationalCost));
router.patch(
  "/operational-costs/:id",
  asyncHandler(controller.updateOperationalCost)
);
router.delete(
  "/operational-costs/:id",
  asyncHandler(controller.deleteOperationalCost)
);

module.exports = router;
