import { Router } from "express";
import * as EmployeeController from "./employee.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import {
  createEmployeeSchema,
  employeeIdParamSchema,
  listEmployeesQuerySchema,
  toggleEmployeeStatusSchema,
  updateEmployeeSchema,
} from "./employee.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.post(
  "/",
  validate(createEmployeeSchema),
  EmployeeController.createEmployee
);
router.get(
  "/",
  validate(listEmployeesQuerySchema, "query"),
  EmployeeController.listEmployees
);
router.get(
  "/:id",
  validate(employeeIdParamSchema, "params"),
  EmployeeController.getEmployeeById
);
router.patch(
  "/:id",
  validate(employeeIdParamSchema, "params"),
  validate(updateEmployeeSchema),
  EmployeeController.updateEmployee
);
router.patch(
  "/:id/status",
  validate(employeeIdParamSchema, "params"),
  validate(toggleEmployeeStatusSchema),
  EmployeeController.toggleEmployeeStatus
);
router.delete(
  "/:id",
  validate(employeeIdParamSchema, "params"),
  EmployeeController.deleteEmployee
);

export default router;
