import { Router } from "express";
import * as CategoryController from "./assetCategory.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import {
  categoryIdParamSchema,
  createCategorySchema,
  listCategoriesQuerySchema,
  toggleCategoryStatusSchema,
  updateCategorySchema,
} from "./assetCategory.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.post(
  "/",
  validate(createCategorySchema),
  CategoryController.createCategory
);
router.get(
  "/",
  validate(listCategoriesQuerySchema, "query"),
  CategoryController.listCategories
);
router.get(
  "/:id",
  validate(categoryIdParamSchema, "params"),
  CategoryController.getCategoryById
);
router.patch(
  "/:id",
  validate(categoryIdParamSchema, "params"),
  validate(updateCategorySchema),
  CategoryController.updateCategory
);
router.patch(
  "/:id/status",
  validate(categoryIdParamSchema, "params"),
  validate(toggleCategoryStatusSchema),
  CategoryController.toggleCategoryStatus
);
router.delete(
  "/:id",
  validate(categoryIdParamSchema, "params"),
  CategoryController.deleteCategory
);

export default router;
