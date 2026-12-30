import { Router } from "express";
import * as InsuranceController from "./insurance.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import { upload } from "../../middlewares/upload.middleware";
import {
  createInsuranceSchema,
  insuranceIdParamSchema,
  listInsuranceQuerySchema,
  updateInsuranceSchema,
} from "./insurance.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.get("/summary", InsuranceController.getInsuranceSummary);
router.post(
  "/",
  validate(createInsuranceSchema),
  InsuranceController.createPolicy
);
router.get(
  "/",
  validate(listInsuranceQuerySchema, "query"),
  InsuranceController.listPolicies
);
router.get(
  "/:id",
  validate(insuranceIdParamSchema, "params"),
  InsuranceController.getPolicyById
);
router.patch(
  "/:id",
  validate(insuranceIdParamSchema, "params"),
  validate(updateInsuranceSchema),
  InsuranceController.updatePolicy
);
router.patch(
  "/:id/document",
  validate(insuranceIdParamSchema, "params"),
  upload.single("document"),
  InsuranceController.uploadPolicyDocument
);
router.delete(
  "/:id/document",
  validate(insuranceIdParamSchema, "params"),
  InsuranceController.removePolicyDocument
);
router.delete(
  "/:id",
  validate(insuranceIdParamSchema, "params"),
  InsuranceController.deletePolicy
);

export default router;
