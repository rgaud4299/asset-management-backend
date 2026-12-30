import { Router } from "express";
import * as AssignmentController from "./assetAssignment.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import { upload } from "../../middlewares/upload.middleware";
import {
  assignmentIdParamSchema,
  createAssignmentSchema,
  listAssignmentsQuerySchema,
  returnAssignmentSchema,
} from "./assetAssignment.validation";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.post(
  "/",
  validate(createAssignmentSchema),
  AssignmentController.createAssignment
);
router.get(
  "/",
  validate(listAssignmentsQuerySchema, "query"),
  AssignmentController.listAssignments
);
router.get(
  "/:id",
  validate(assignmentIdParamSchema, "params"),
  AssignmentController.getAssignmentById
);
router.patch(
  "/:id/return",
  validate(assignmentIdParamSchema, "params"),
  validate(returnAssignmentSchema),
  AssignmentController.returnAssignment
);
router.patch(
  "/:id/signature",
  validate(assignmentIdParamSchema, "params"),
  upload.single("signature"),
  AssignmentController.uploadAssignmentSignature
);
router.delete(
  "/:id",
  validate(assignmentIdParamSchema, "params"),
  AssignmentController.deleteAssignment
);

export default router;
