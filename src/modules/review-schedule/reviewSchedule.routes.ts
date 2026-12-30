import { Router } from "express";
import * as ReviewController from "./reviewSchedule.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import { upload } from "../../middlewares/upload.middleware";
import {
  createReviewScheduleSchema,
  listReviewSchedulesQuerySchema,
  reviewIdParamSchema,
  updateReviewScheduleSchema,
  updateReviewStatusSchema,
} from "./reviewSchedule.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.get("/next-code", ReviewController.getNextReviewCode);
router.post(
  "/",
  validate(createReviewScheduleSchema),
  ReviewController.createReviewSchedule
);
router.get(
  "/",
  validate(listReviewSchedulesQuerySchema, "query"),
  ReviewController.listReviewSchedules
);
router.get(
  "/:id",
  validate(reviewIdParamSchema, "params"),
  ReviewController.getReviewScheduleById
);
router.patch(
  "/:id",
  validate(reviewIdParamSchema, "params"),
  validate(updateReviewScheduleSchema),
  ReviewController.updateReviewSchedule
);
router.patch(
  "/:id/status",
  validate(reviewIdParamSchema, "params"),
  validate(updateReviewStatusSchema),
  ReviewController.updateReviewStatus
);
router.patch(
  "/:id/attachment",
  validate(reviewIdParamSchema, "params"),
  upload.single("attachment"),
  ReviewController.uploadReviewAttachment
);
router.delete(
  "/:id/attachment",
  validate(reviewIdParamSchema, "params"),
  ReviewController.removeReviewAttachment
);
router.delete(
  "/:id",
  validate(reviewIdParamSchema, "params"),
  ReviewController.deleteReviewSchedule
);

export default router;
