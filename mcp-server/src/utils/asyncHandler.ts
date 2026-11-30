import type { NextFunction, Request, Response } from "express";

/**
 * Wraps an async Express route handler. Rejections are forwarded to
 * Express's error-handling middleware (via `next`) instead of crashing
 * the process or leaving the request hanging.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch((err: unknown) => next(err));
  };
}