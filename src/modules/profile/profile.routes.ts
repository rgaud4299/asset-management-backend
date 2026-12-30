import { Router } from "express";
import * as ProfileController from "./profile.controller";
import { authorize } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate";
import { upload } from "../../middlewares/upload.middleware";
import {
  deleteAccountSchema,
  updateProfileSchema,
} from "./profile.validation";

const router = Router();

router.use(authorize());

router.get("/", ProfileController.getProfile);
router.patch("/", validate(updateProfileSchema), ProfileController.updateProfile);
router.patch(
  "/photo",
  upload.single("photo"),
  ProfileController.updateProfilePhoto
);
router.delete("/photo", ProfileController.removeProfilePhoto);
router.delete(
  "/",
  validate(deleteAccountSchema),
  ProfileController.deleteAccount
);

export default router;
