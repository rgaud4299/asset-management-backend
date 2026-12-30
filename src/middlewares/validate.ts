import { Request, Response, NextFunction } from "express";
import { ZodType, ZodError } from "zod";
import { apiResponseErr } from "../utils/response";
import { statusCode } from "../utils/constants";

type ValidationSource = "body" | "query" | "params";

export const validate = (
  schema: ZodType,
  source: ValidationSource = "body"
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(req[source]);
      if (source === "body") {
        req.body = parsed;
      } else {
        Object.assign(req[source], parsed);
      }
      next();
    } catch (error: any) {
      if (error instanceof ZodError) {
        return apiResponseErr(
          null,
          false,
          statusCode.badRequest,
          error.issues?.[0]?.message || "Validation error",
          res
        );
      }

      return apiResponseErr(
        null,
        false,
        statusCode.badRequest,
        error?.issues?.[0]?.message ||
          error?.errors?.[0]?.message ||
          "Validation error",
        res
      );
    }
  };
};
