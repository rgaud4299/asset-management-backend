import "dotenv/config";
import prisma from "../config/prisma";
import { hashPassword } from "../utils/hash";

async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@assetmanagement.local";
  const password = process.env.ADMIN_PASSWORD || "Admin@123456";
  const fullName = process.env.ADMIN_NAME || "System Admin";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin user already exists: ${email}`);
    return;
  }

  const hashedPassword = await hashPassword(password);
  const admin = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      fullName,
      role: "ADMIN",
      isEmailVerified: true,
      isActive: true,
    },
  });

  console.log(`Admin user created: ${admin.email} (id: ${admin.id})`);
}

main()
  .catch((err) => {
    console.error("Failed to seed admin:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
