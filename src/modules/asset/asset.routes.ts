import { Router } from "express";
import * as AssetController from "./asset.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import { upload } from "../../middlewares/upload.middleware";
import {
  assetIdParamSchema,
  createAssetSchema,
  listAssetsQuerySchema,
  updateAssetSchema,
  updateAssetStatusSchema,
} from "./asset.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.get("/next-codes", AssetController.getNextAssetCodes);
router.get("/bulk-template", AssetController.downloadBulkTemplate);
router.post(
  "/bulk-upload",
  upload.single("file"),
  AssetController.bulkUploadAssets
);
router.post("/", validate(createAssetSchema), AssetController.createAsset);
router.get(
  "/",
  validate(listAssetsQuerySchema, "query"),
  AssetController.listAssets
);
router.get(
  "/:id",
  validate(assetIdParamSchema, "params"),
  AssetController.getAssetById
);
router.patch(
  "/:id",
  validate(assetIdParamSchema, "params"),
  validate(updateAssetSchema),
  AssetController.updateAsset
);
router.patch(
  "/:id/status",
  validate(assetIdParamSchema, "params"),
  validate(updateAssetStatusSchema),
  AssetController.updateAssetStatus
);
router.patch(
  "/:id/photo",
  validate(assetIdParamSchema, "params"),
  upload.single("photo"),
  AssetController.uploadAssetPhoto
);
router.patch(
  "/:id/invoice",
  validate(assetIdParamSchema, "params"),
  upload.single("invoice"),
  AssetController.uploadAssetInvoice
);
router.delete(
  "/:id",
  validate(assetIdParamSchema, "params"),
  AssetController.deleteAsset
);

export default router;
