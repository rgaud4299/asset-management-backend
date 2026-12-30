import { Router } from "express";
import * as AuthController from "./auth.controller";
import { validate } from "../../middlewares/validate";
import { authorize } from "../../middlewares/auth.middleware";
import {
  loginSchema,
  signupSchema,
  verifyEmailOtpSchema,
  forgotPasswordSchema,
  verifyForgotPasswordOtpSchema,
  resetPasswordSchema,
  refreshTokenSchema,
  changePasswordSchema,
} from "./auth.validation";

const router = Router();

// ─── Public Auth ─────────────────────────────────────────────────────────────
router.post("/login", validate(loginSchema), AuthController.loginWithEmail);

router.post("/signup", validate(signupSchema), AuthController.sendSignupEmailOtp);
router.post("/signup/verify-otp", validate(verifyEmailOtpSchema), AuthController.verifySignupEmailOtp);
router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  AuthController.sendForgotPasswordOtp
);

router.post(
  "/forgot-password/verify-otp",
  validate(verifyForgotPasswordOtpSchema),
  AuthController.verifyForgotPasswordOtp
);

router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  AuthController.resetPassword
);

router.post(
  "/refresh-token",
  validate(refreshTokenSchema),
  AuthController.refreshToken
);

// ─── Protected Auth ──────────────────────────────────────────────────────────
router.use(authorize());

router.post("/logout", AuthController.logout);
router.patch(
  "/change-password",
  validate(changePasswordSchema),
  AuthController.changePassword
);

export default router;
