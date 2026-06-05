import { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ApiError } from "../utils/apiError";

export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      error: {
        code: error.code,
        details: error.details
      }
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const field = Array.isArray(error.meta?.target) ? error.meta.target[0] : "sku";
    const value = field === "sku" && typeof req.body?.sku === "string" ? req.body.sku : undefined;

    return res.status(409).json({
      success: false,
      message: "Product with this SKU already exists",
      error: {
        code: "DUPLICATE_SKU",
        details: {
          field,
          value
        }
      }
    });
  }

  console.error(error);

  return res.status(500).json({
    success: false,
    message: "Something went wrong",
    error: {
      code: "INTERNAL_SERVER_ERROR",
      details: {}
    }
  });
}
