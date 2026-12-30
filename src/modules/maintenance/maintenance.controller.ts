import { Request, Response } from "express";
import * as MaintenanceService from "./maintenance.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const getMaintenanceSummary = catchAsync(
  async (_req: Request, res: Response) => {
    const data = await MaintenanceService.getMaintenanceSummary();
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Maintenance summary fetched successfully",
      null,
      res
    );
  }
);

export const createMaintenance = catchAsync(
  async (req: Request, res: Response) => {
    const data = await MaintenanceService.createMaintenance(req.body);
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      "Maintenance scheduled successfully",
      null,
      res
    );
  }
);

export const listMaintenances = catchAsync(
  async (req: Request, res: Response) => {
    const { maintenances, summary, pagination } =
      await MaintenanceService.listMaintenances(req.query as any);
    return res.status(statusCode.success).json({
      data: maintenances,
      summary,
      success: true,
      responseCode: statusCode.success,
      message: "Maintenance records fetched successfully",
      pagination,
    });
  }
);

export const getMaintenanceById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await MaintenanceService.getMaintenanceById(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Maintenance record fetched successfully",
      null,
      res
    );
  }
);

export const updateMaintenance = catchAsync(
  async (req: Request, res: Response) => {
    const data = await MaintenanceService.updateMaintenance(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Maintenance updated successfully",
      null,
      res
    );
  }
);

export const updateMaintenanceStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await MaintenanceService.updateMaintenanceStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Maintenance status updated successfully",
      null,
      res
    );
  }
);

export const uploadReference = catchAsync(
  async (req: Request, res: Response) => {
    const data = await MaintenanceService.uploadReference(
      String(req.params.id),
      req.file
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Reference document uploaded successfully",
      null,
      res
    );
  }
);

export const uploadInvoice = catchAsync(async (req: Request, res: Response) => {
  const data = await MaintenanceService.uploadInvoice(
    String(req.params.id),
    req.file
  );
  return apiResponseSuccess(
    data,
    true,
    statusCode.success,
    "Maintenance invoice uploaded successfully",
    null,
    res
  );
});

export const deleteMaintenance = catchAsync(
  async (req: Request, res: Response) => {
    const data = await MaintenanceService.deleteMaintenance(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Maintenance record deleted successfully",
      null,
      res
    );
  }
);
