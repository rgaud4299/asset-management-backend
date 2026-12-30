import { Request, Response, NextFunction } from "express";
import { verifyToken, TokenPayload } from "../utils/jwt";
import prisma from "../config/prisma";
import { apiResponseErr } from "../utils/response";
import { statusCode } from "../utils/constants";
import { TokenExpiredError, JsonWebTokenError } from "jsonwebtoken";

interface AuthorizeOptions {
  roles?: string[];
}

export const authorize = (options: AuthorizeOptions = {}) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return apiResponseErr(
          null,
          false,
          statusCode.unauthorize,
          "Unauthorized",
          res
        );
      }

      const token = authHeader.split(" ")[1];
      const decoded = verifyToken(token, "access") as TokenPayload;

      if (!decoded?.id || !decoded?.role) {
        return apiResponseErr(
          null,
          false,
          statusCode.unauthorize,
          "Invalid token payload",
          res
        );
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
      });

      if (!user) {
        return apiResponseErr(
          null,
          false,
          statusCode.unauthorize,
          "User no longer exists",
          res
        );
      }

      if (!user.isActive) {
        return apiResponseErr(
          null,
          false,
          statusCode.forbidden,
          "Account is disabled",
          res
        );
      }

      if (
        decoded.tokenVersion !== undefined &&
        decoded.tokenVersion !== user.tokenVersion
      ) {
        return apiResponseErr(
          null,
          false,
          statusCode.unauthorize,
          "Unauthorized",
          res
        );
      }

      req.userId = user.id;
      req.role = user.role;

      if (options.roles?.length && !options.roles.includes(user.role)) {
        return apiResponseErr(
          null,
          false,
          statusCode.forbidden,
          `Access denied. Required roles: ${options.roles.join(", ")}`,
          res
        );
      }

      next();
    } catch (err: any) {
      console.error("[authorize middleware]", err);
      let errMsg = "Unauthorized";
      if (err instanceof TokenExpiredError) {
        errMsg = "Token expired";
      } else if (err instanceof JsonWebTokenError) {
        errMsg = "Invalid token";
      }
      return apiResponseErr(null, false, statusCode.unauthorize, errMsg, res);
    }
  };
};
