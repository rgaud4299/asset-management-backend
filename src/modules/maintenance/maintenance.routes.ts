import { Router } from "express";
import * as MaintenanceController from "./maintenance.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import { upload } from "../../middlewares/upload.middleware";
import {
  createMaintenanceSchema,
  listMaintenancesQuerySchema,
  maintenanceIdParamSchema,
  updateMaintenanceSchema,
  updateMaintenanceStatusSchema,
} from "./maintenance.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.get("/summary", MaintenanceController.getMaintenanceSummary);
router.post(
  "/",
  validate(createMaintenanceSchema),
  MaintenanceController.createMaintenance
);
router.get(
  "/",
  validate(listMaintenancesQuerySchema, "query"),
  MaintenanceController.listMaintenances
);
router.get(
  "/:id",
  validate(maintenanceIdParamSchema, "params"),
  MaintenanceController.getMaintenanceById
);
router.patch(
  "/:id",
  validate(maintenanceIdParamSchema, "params"),
  validate(updateMaintenanceSchema),
  MaintenanceController.updateMaintenance
);
router.patch(
  "/:id/status",
  validate(maintenanceIdParamSchema, "params"),
  validate(updateMaintenanceStatusSchema),
  MaintenanceController.updateMaintenanceStatus
);
router.patch(
  "/:id/reference",
  validate(maintenanceIdParamSchema, "params"),
  upload.single("reference"),
  MaintenanceController.uploadReference
);
router.patch(
  "/:id/invoice",
  validate(maintenanceIdParamSchema, "params"),
  upload.single("invoice"),
  MaintenanceController.uploadInvoice
);
router.delete(
  "/:id",
  validate(maintenanceIdParamSchema, "params"),
  MaintenanceController.deleteMaintenance
);

export default router;
