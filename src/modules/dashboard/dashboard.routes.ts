import { Router } from "express";
import * as DashboardController from "./dashboard.controller";
import { authorize } from "../../middlewares/auth.middleware";

const router = Router();

router.use(authorize({ roles: ["ADMIN"] }));

router.get("/summary", DashboardController.getSummary);

export default router;
