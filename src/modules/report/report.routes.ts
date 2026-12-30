import { Router } from "express";
import * as ReportController from "./report.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import {
  assetAssignedReportQuerySchema,
  locationWiseReportQuerySchema,
  reviewAuditReportQuerySchema,
} from "./report.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.get(
  "/asset-assigned",
  validate(assetAssignedReportQuerySchema, "query"),
  ReportController.getAssetAssignedReport
);
router.get(
  "/location-wise",
  validate(locationWiseReportQuerySchema, "query"),
  ReportController.getLocationWiseReport
);
router.get(
  "/review-audit",
  validate(reviewAuditReportQuerySchema, "query"),
  ReportController.getReviewAuditReport
);

export default router;
