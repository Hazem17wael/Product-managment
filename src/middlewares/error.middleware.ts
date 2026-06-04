import { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ApiError } from "../utils/apiError";

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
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
    return res.status(409).json({
      success: false,
      message: "Product SKU already exists",
      error: {
        code: "DUPLICATE_SKU",
        details: {}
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
