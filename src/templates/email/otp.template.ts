export const getOtpEmailTemplate = (otp: string): string => {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #111827; margin-top: 0;">Verification Code</h2>
      <p style="color: #374151; font-size: 14px;">Use the following OTP to verify your email address. It expires in 10 minutes.</p>
      <div style="background: #f3f4f6; padding: 16px; border-radius: 6px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #111827; margin: 20px 0;">
        ${otp}
      </div>
      <p style="color: #6b7280; font-size: 12px;">If you did not request this code, please ignore this email.</p>
    </div>
  `;
};
