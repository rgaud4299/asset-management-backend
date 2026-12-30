import { Router } from "express";
import * as VendorController from "./vendor.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import {
  createVendorSchema,
  listVendorsQuerySchema,
  toggleVendorStatusSchema,
  updateVendorSchema,
  vendorIdParamSchema,
} from "./vendor.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.get("/next-code", VendorController.getNextVendorCode);
router.post("/", validate(createVendorSchema), VendorController.createVendor);
router.get(
  "/",
  validate(listVendorsQuerySchema, "query"),
  VendorController.listVendors
);
router.get(
  "/:id",
  validate(vendorIdParamSchema, "params"),
  VendorController.getVendorById
);
router.patch(
  "/:id",
  validate(vendorIdParamSchema, "params"),
  validate(updateVendorSchema),
  VendorController.updateVendor
);
router.patch(
  "/:id/status",
  validate(vendorIdParamSchema, "params"),
  validate(toggleVendorStatusSchema),
  VendorController.toggleVendorStatus
);
router.delete(
  "/:id",
  validate(vendorIdParamSchema, "params"),
  VendorController.deleteVendor
);

export default router;
