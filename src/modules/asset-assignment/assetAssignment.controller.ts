import { Request, Response } from "express";
import * as AssignmentService from "./assetAssignment.service";
import { apiResponseSuccess } from "../../utils/response";
import { catchAsync } from "../../utils/catchAsync";
import { statusCode } from "../../utils/constants";

export const createAssignment = catchAsync(
  async (req: Request, res: Response) => {
    const result = await AssignmentService.createAssignment(
      req.userId!,
      req.body
    );
    if (result.isBatch) {
      return apiResponseSuccess(
        {
          assignments: result.assignments,
          count: result.count,
          totalUnits: result.totalUnits,
        },
        true,
        statusCode.create,
        `${result.count} asset(s) assigned successfully`,
        null,
        res
      );
    }
    return apiResponseSuccess(
      result.assignment,
      true,
      statusCode.create,
      "Asset assigned successfully",
      null,
      res
    );
  }
);

export const listAssignments = catchAsync(
  async (req: Request, res: Response) => {
    const { assignments, pagination } =
      await AssignmentService.listAssignments(req.query as any);
    return apiResponseSuccess(
      assignments,
      true,
      statusCode.success,
      "Assignments fetched successfully",
      pagination,
      res
    );
  }
);

export const getAssignmentById = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AssignmentService.getAssignmentById(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Assignment fetched successfully",
      null,
      res
    );
  }
);

export const returnAssignment = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AssignmentService.returnAssignment(
      String(req.params.id),
      req.body
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Asset returned successfully",
      null,
      res
    );
  }
);

export const uploadAssignmentSignature = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AssignmentService.uploadAssignmentSignature(
      String(req.params.id),
      req.file
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Signature uploaded successfully",
      null,
      res
    );
  }
);

export const deleteAssignment = catchAsync(
  async (req: Request, res: Response) => {
    const data = await AssignmentService.deleteAssignment(
      String(req.params.id)
    );
    return apiResponseSuccess(
      data,
      true,
      statusCode.success,
      "Assignment deleted successfully",
      null,
      res
    );
  }
);
