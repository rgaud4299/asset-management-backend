import { Request, Response } from "express";
import * as ReportService from "./report.service";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const getAssetAssignedReport = catchAsync(
  async (req: Request, res: Response) => {
    const result = await ReportService.getAssetAssignedReport(req.query as any);
    return res.status(statusCode.success).json({
      data: result.data,
      view: result.view,
      summary: result.summary,
      success: true,
      responseCode: statusCode.success,
      message: "Asset assigned report fetched successfully",
      pagination: result.pagination,
    });
  }
);

export const getLocationWiseReport = catchAsync(
  async (req: Request, res: Response) => {
    const result = await ReportService.getLocationWiseReport(req.query as any);
    return res.status(statusCode.success).json({
      data: result.locations,
      grandSummary: result.grandSummary,
      success: true,
      responseCode: statusCode.success,
      message: "Location-wise asset report fetched successfully",
      pagination: result.pagination,
    });
  }
);

export const getReviewAuditReport = catchAsync(
  async (req: Request, res: Response) => {
    const result = await ReportService.getReviewAuditReport(req.query as any);
    return res.status(statusCode.success).json({
      data: result.audits,
      summary: result.summary,
      success: true,
      responseCode: statusCode.success,
      message: "Review & audit report fetched successfully",
      pagination: result.pagination,
    });
  }
);
