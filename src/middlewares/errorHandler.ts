import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { apiResponseErr } from "../utils/response";
import { AppError } from "../utils/appError";
import { statusCode } from "../utils/constants";

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof AppError) {
    return apiResponseErr(null, false, err.statusCode, err.message, res);
  }

  if (err instanceof ZodError) {
    const message = err.issues?.[0]?.message || "Validation error";
    return apiResponseErr(null, false, statusCode.badRequest, message, res);
  }

  // Handle Prisma unique / not-found errors
  if (err?.code === "P2002") {
    return apiResponseErr(
      null,
      false,
      statusCode.conflict,
      "A record with this unique value already exists",
      res
    );
  }

  if (err?.code === "P2025") {
    return apiResponseErr(
      null,
      false,
      statusCode.notFound,
      "Record not found",
      res
    );
  }

  console.error("[Global Error Handler]", err);
  const message =
    process.env.NODE_ENV === "production"
      ? "Internal Server Error"
      : err?.message || "Internal Server Error";

  return apiResponseErr(
    null,
    false,
    err?.statusCode || statusCode.internalServerError,
    message,
    res
  );
};
