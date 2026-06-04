import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../utils/apiError";

type RequestSource = "body" | "query" | "params";

export function validate(schema: z.ZodType, source: RequestSource = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message
      }));

      return next(new ApiError(400, "VALIDATION_ERROR", "Validation failed", { issues }));
    }

    (req as unknown as Record<RequestSource, unknown>)[source] = result.data;
    return next();
  };
}
