import { Request, Response } from "express";
import * as ReviewService from "./reviewSchedule.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const getNextReviewCode = catchAsync(
  async (_req: Request, res: Response) => {
    const reviewCode = await ReviewService.generateNextReviewCode();
    return apiResponseSuccess(
      { reviewCode },
      true,
      statusCode.success,
      "Next review ID generated",
      null,
      res
    );
  }
);

export const createReviewSchedule = catchAsync(
  async (req: Request, res: Response) => {
    const user = (req as any).user;
    const data = await ReviewService.createReviewSchedule(req.body, user);
    return apiResponseSuccess(
      data,
      true,
      statusCode.create,
      "Review schedule created successfully",
      null,
      res
    );
  }
);

export const listReviewSchedules = catchAsync(
  async (req: Request, res: Response) => {
    const { schedules, summary, pagination } =
      await ReviewService.listReviewSchedules(req.query as any);
    return res.status(statusCode.success).json({
      data: schedules,
      summary,
      success: true,
      responseCode: statusCode.success,
      message: "Review schedules fetched successfully",
      pagination,
    });
  }
);

export const getReviewScheduleById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await ReviewService.getReviewScheduleById(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Review schedule fetched successfully",
      null,
      res
    );
  }
);

export const updateReviewSchedule = catchAsync(
  async (req: Request, res: Response) => {
    const data = await ReviewService.updateReviewSchedule(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Review schedule updated successfully",
      null,
      res
    );
  }
);

export const updateReviewStatus = catchAsync(
  async (req: Request, res: Response) => {
    const data = await ReviewService.updateReviewStatus(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Review status updated successfully",
      null,
      res
    );
  }
);

export const uploadReviewAttachment = catchAsync(
  async (req: Request, res: Response) => {
    const data = await ReviewService.uploadReviewAttachment(
      String(req.params.id),
      req.file
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Review attachment uploaded successfully",
      null,
      res
    );
  }
);

export const removeReviewAttachment = catchAsync(
  async (req: Request, res: Response) => {
    const data = await ReviewService.removeReviewAttachment(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Review attachment removed successfully",
      null,
      res
    );
  }
);

export const deleteReviewSchedule = catchAsync(
  async (req: Request, res: Response) => {
    const data = await ReviewService.deleteReviewSchedule(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Review schedule deleted successfully",
      null,
      res
    );
  }
);
