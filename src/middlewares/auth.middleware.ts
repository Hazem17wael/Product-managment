import { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/apiError";

export type UserRole = "admin" | "user";

declare global {
  namespace Express {
    interface Request {
      userRole?: UserRole;
    }
  }
}

export function authenticateRole(req: Request, _res: Response, next: NextFunction) {
  const roleHeader = req.header("X-User-Role");
  const role = roleHeader?.trim().toLowerCase();

  if (role !== "admin" && role !== "user") {
    return next(new ApiError(401, "UNAUTHORIZED", "Authentication required", "X-User-Role header is missing or invalid"));
  }

  req.userRole = role;
  return next();
}

export function authorizeRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.userRole) {
      return next(new ApiError(401, "UNAUTHORIZED", "Authentication required", "X-User-Role header is missing or invalid"));
    }

    if (!roles.includes(req.userRole)) {
      return next(
        new ApiError(
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action",
          "Admin role required for this operation"
        )
      );
    }

    return next();
  };
}
