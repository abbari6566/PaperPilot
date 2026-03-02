import type { Request, Response } from "express";

export function notFoundMiddleware(req: Request, res: Response): void {
  res.status(404).json({
    requestId: req.requestId,
    error: "Route not found"
  });
}
