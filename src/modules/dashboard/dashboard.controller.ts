import { Request, Response } from "express";
import * as DashboardService from "./dashboard.service";
import { catchAsync } from "../../utils/catchAsync";
import { apiResponseSuccess } from "../../utils/response";
import { statusCode } from "../../utils/constants";

export const getSummary = catchAsync(async (_req: Request, res: Response) => {
  const data = await DashboardService.getDashboardSummary();
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Dashboard summary fetched successfully",
    null,
    res
  );
});
