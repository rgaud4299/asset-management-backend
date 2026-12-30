import "dotenv/config";
import express, { Request, Response } from "express";
import http from "http";
import path from "path";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";

import "./types/global";
import prisma from "./config/prisma";
import redis from "./config/redis";
import { initFirebase } from "./config/firebase";
import { startJobs, shutdownJobs } from "./jobs";
import { globalErrorHandler } from "./middlewares/errorHandler";
import { apiResponseErr } from "./utils/response";
import { statusCode } from "./utils/constants";

// Module Routers
import authRouter from "./modules/auth/auth.routes";
import profileRouter from "./modules/profile/profile.routes";
import notificationRouter from "./modules/notification/notification.routes";
import categoryRouter from "./modules/asset-category/assetCategory.routes";
import subcategoryRouter from "./modules/asset-subcategory/assetSubcategory.routes";
import locationRouter from "./modules/location/location.routes";
import departmentRouter from "./modules/department/department.routes";
import employeeRouter from "./modules/employee/employee.routes";
import vendorRouter from "./modules/vendor/vendor.routes";
import assetRouter from "./modules/asset/asset.routes";
import assetAssignmentRouter from "./modules/asset-assignment/assetAssignment.routes";
import insuranceRouter from "./modules/insurance/insurance.routes";
import maintenanceRouter from "./modules/maintenance/maintenance.routes";
import amcContractRouter from "./modules/amc-contract/amcContract.routes";
import reviewScheduleRouter from "./modules/review-schedule/reviewSchedule.routes";
import reportRouter from "./modules/report/report.routes";
import dashboardRouter from "./modules/dashboard/dashboard.routes";

const app = express();
const server = http.createServer(app);

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.use(
  express.json({
    limit: "10mb",
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// ─── Health Check ────────────────────────────────────────────────────────────
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "UP",
    message: "Asset Management Backend is running",
  });
});

// ─── API Routes ──────────────────────────────────────────────────────────────
app.use("/api/auth/v1", authRouter);
app.use("/api/profile/v1", profileRouter);
app.use("/api/notifications/v1", notificationRouter);
app.use("/api/asset-categories/v1", categoryRouter);
app.use("/api/asset-subcategories/v1", subcategoryRouter);
app.use("/api/locations/v1", locationRouter);
app.use("/api/departments/v1", departmentRouter);
app.use("/api/employees/v1", employeeRouter);
app.use("/api/vendors/v1", vendorRouter);
app.use("/api/assets/v1", assetRouter);
app.use("/api/asset-assignments/v1", assetAssignmentRouter);
app.use("/api/insurances/v1", insuranceRouter);
app.use("/api/maintenances/v1", maintenanceRouter);
app.use("/api/amc-contracts/v1", amcContractRouter);
app.use("/api/review-schedules/v1", reviewScheduleRouter);
app.use("/api/reports/v1", reportRouter);
app.use("/api/dashboard/v1", dashboardRouter);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req: Request, res: Response) => {
  return apiResponseErr(
    null,
    false,
    statusCode.notFound,
    `Route not found: ${req.method} ${req.originalUrl}`,
    res
  );
});

// ─── Global Error Handler (must be registered AFTER routes) ──────────────────
app.use(globalErrorHandler);

// ─── Server Bootstrap ────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "localhost";

async function bootstrap() {
  try {
    // 1. Connect PostgreSQL via Prisma
    await prisma.$connect();
    console.log("[Database] PostgreSQL connected successfully");

    // 2. Initialize Firebase Admin SDK (push notifications)
    initFirebase();

    // 3. Connect Redis & start BullMQ workers + cron schedulers
    if (process.env.ENABLE_BULLMQ !== "false") {
      await redis.connect();
      await startJobs();
    } else {
      console.log("[BullMQ] Disabled via ENABLE_BULLMQ=false");
    }

    server.listen(PORT, HOST, () => {
      console.log(`[Server] Running at http://${HOST}:${PORT}`);
    });
    
  } catch (error) {
    console.error("[Bootstrap] Failed to start application:", error);
    process.exit(1);
  }
}

// ─── Graceful Shutdown ───────────────────────────────────────────────────────
const gracefulShutdown = async (signal: string) => {
  console.log(`\n[Shutdown] Received ${signal}, shutting down gracefully...`);
  try {
    await shutdownJobs();
    if (redis.status === "ready" || redis.status === "connect") {
      await redis.quit();
    }
    await prisma.$disconnect();
    server.close(() => {
      console.log("[Shutdown] HTTP server closed");
      process.exit(0);
    });
  } catch (err) {
    console.error("[Shutdown] Error during shutdown:", err);
    process.exit(1);
  }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

bootstrap();
