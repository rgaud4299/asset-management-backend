import { Router } from "express";
import * as DepartmentController from "./department.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import {
  createDepartmentSchema,
  departmentIdParamSchema,
  listDepartmentsQuerySchema,
  toggleDepartmentStatusSchema,
  updateDepartmentSchema,
} from "./department.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.post(
  "/",
  validate(createDepartmentSchema),
  DepartmentController.createDepartment
);
router.get(
  "/",
  validate(listDepartmentsQuerySchema, "query"),
  DepartmentController.listDepartments
);
router.get(
  "/:id",
  validate(departmentIdParamSchema, "params"),
  DepartmentController.getDepartmentById
);
router.patch(
  "/:id",
  validate(departmentIdParamSchema, "params"),
  validate(updateDepartmentSchema),
  DepartmentController.updateDepartment
);
router.patch(
  "/:id/status",
  validate(departmentIdParamSchema, "params"),
  validate(toggleDepartmentStatusSchema),
  DepartmentController.toggleDepartmentStatus
);
router.delete(
  "/:id",
  validate(departmentIdParamSchema, "params"),
  DepartmentController.deleteDepartment
);

export default router;
