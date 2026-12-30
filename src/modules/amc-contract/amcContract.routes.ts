import { Router } from "express";
import * as AmcController from "./amcContract.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import { upload } from "../../middlewares/upload.middleware";
import {
  amcIdParamSchema,
  createAmcContractSchema,
  listAmcContractsQuerySchema,
  updateAmcContractSchema,
  updateAmcStatusSchema,
} from "./amcContract.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.post(
  "/",
  validate(createAmcContractSchema),
  AmcController.createAmcContract
);
router.get(
  "/",
  validate(listAmcContractsQuerySchema, "query"),
  AmcController.listAmcContracts
);
router.get(
  "/:id",
  validate(amcIdParamSchema, "params"),
  AmcController.getAmcContractById
);
router.patch(
  "/:id",
  validate(amcIdParamSchema, "params"),
  validate(updateAmcContractSchema),
  AmcController.updateAmcContract
);
router.patch(
  "/:id/status",
  validate(amcIdParamSchema, "params"),
  validate(updateAmcStatusSchema),
  AmcController.updateAmcStatus
);
router.patch(
  "/:id/document",
  validate(amcIdParamSchema, "params"),
  upload.single("document"),
  AmcController.uploadContractDocument
);
router.delete(
  "/:id/document",
  validate(amcIdParamSchema, "params"),
  AmcController.removeContractDocument
);
router.delete(
  "/:id",
  validate(amcIdParamSchema, "params"),
  AmcController.deleteAmcContract
);

export default router;
