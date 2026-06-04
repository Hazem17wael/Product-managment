export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "DUPLICATE_SKU"
  | "INTERNAL_SERVER_ERROR";

export class ApiError extends Error {
  statusCode: number;
  code: ErrorCode;
  details: unknown;

  constructor(statusCode: number, code: ErrorCode, message: string, details: unknown = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
