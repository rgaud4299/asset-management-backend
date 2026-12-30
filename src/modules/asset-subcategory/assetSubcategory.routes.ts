import { Router } from "express";
import * as SubcategoryController from "./assetSubcategory.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import {
  createSubcategorySchema,
  listSubcategoriesQuerySchema,
  subcategoryIdParamSchema,
  toggleSubcategoryStatusSchema,
  updateSubcategorySchema,
} from "./assetSubcategory.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.post(
  "/",
  validate(createSubcategorySchema),
  SubcategoryController.createSubcategory
);
router.get(
  "/",
  validate(listSubcategoriesQuerySchema, "query"),
  SubcategoryController.listSubcategories
);
router.get(
  "/:id",
  validate(subcategoryIdParamSchema, "params"),
  SubcategoryController.getSubcategoryById
);
router.patch(
  "/:id",
  validate(subcategoryIdParamSchema, "params"),
  validate(updateSubcategorySchema),
  SubcategoryController.updateSubcategory
);
router.patch(
  "/:id/status",
  validate(subcategoryIdParamSchema, "params"),
  validate(toggleSubcategoryStatusSchema),
  SubcategoryController.toggleSubcategoryStatus
);
router.delete(
  "/:id",
  validate(subcategoryIdParamSchema, "params"),
  SubcategoryController.deleteSubcategory
);

export default router;
