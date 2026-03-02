import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "../lib/http-error";
import { logger } from "../lib/logger";

export function errorHandlerMiddleware(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (error instanceof ZodError) {
    res.status(400).json({
      requestId: req.requestId,
      error: "Validation failed",
      details: error.issues
    });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.statusCode).json({
      requestId: req.requestId,
      error: error.message
    });
    return;
  }

  logger.error({ err: error, requestId: req.requestId }, "Unhandled API error");
  res.status(500).json({
    requestId: req.requestId,
    error: "Internal server error"
  });
}
