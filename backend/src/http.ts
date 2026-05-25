import { Response } from "express";
import { randomUUID } from "node:crypto";

type ApiMeta = {
  requestId: string;
  timestamp: string;
};

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "PRODUCT_NOT_FOUND"
  | "INSUFFICIENT_STOCK"
  | "ERP_UNAVAILABLE"
  | "CHECKOUT_ERROR";

export function createMeta(): ApiMeta {
  return {
    requestId: randomUUID(),
    timestamp: new Date().toISOString()
  };
}

export function sendSuccess<T>(
  response: Response,
  statusCode: number,
  data: T,
  meta: ApiMeta
) {
  return response.status(statusCode).json({
    ok: true,
    data,
    meta
  });
}

export function sendError(
  response: Response,
  statusCode: number,
  code: ApiErrorCode,
  message: string,
  meta: ApiMeta,
  details?: unknown
) {
  return response.status(statusCode).json({
    ok: false,
    error: {
      code,
      message,
      details
    },
    meta
  });
}
