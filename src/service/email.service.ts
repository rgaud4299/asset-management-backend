import nodemailer from "nodemailer";
import { AppError } from "../utils/appError";
import { statusCode } from "../utils/constants";
import { getOtpEmailTemplate } from "../templates/email/otp.template";
import { getResetPasswordEmailTemplate } from "../templates/email/resetPassword.template";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
});

const FROM_NAME = process.env.MAIL_FROM_NAME || "Asset Management";

export const sendEmail = async (options: {
  to: string;
  subject: string;
  html: string;
}) => {
  try {
    await transporter.sendMail({
      from: `"${FROM_NAME}" <${process.env.SMTP_EMAIL}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    console.log(`[Email] Sent to ${options.to}: ${options.subject}`);
  } catch (error) {
    console.error("[Email] Send error:", error);
    throw new AppError(
      statusCode.internalServerError,
      "Failed to send email"
    );
  }
};

export const sendOtpEmail = async (to: string, otp: string) => {
  const html = getOtpEmailTemplate(otp);
  await sendEmail({
    to,
    subject: `Your OTP for ${FROM_NAME}`,
    html,
  });
};

export const sendResetPasswordEmail = async (to: string, resetLink: string) => {
  const html = getResetPasswordEmailTemplate(resetLink);
  await sendEmail({
    to,
    subject: `Reset Your ${FROM_NAME} Password`,
    html,
  });
};
