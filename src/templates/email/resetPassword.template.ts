export const getResetPasswordEmailTemplate = (resetLink: string): string => {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #111827; margin-top: 0;">Reset Your Password</h2>
      <p style="color: #374151; font-size: 14px;">Click the button below to reset your password. This link expires in 10 minutes.</p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${resetLink}" style="background: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; display: inline-block;">
          Reset Password
        </a>
      </div>
      <p style="color: #6b7280; font-size: 12px;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `;
};
