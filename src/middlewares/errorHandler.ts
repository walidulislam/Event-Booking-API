import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors.js';
import { sendError } from '../utils/response.js';

interface MongoDuplicateKeyError extends Error {
  code?: number;
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.message);
    return;
  }

  // Handle invalid JSON payload
  if (err instanceof SyntaxError && 'status' in err && err.status === 400 && 'body' in err) {
    sendError(res, 400, 'Invalid JSON payload in request body.');
    return;
  }

  // Handle MongoDB duplicate key error
  const mongoErr = err as MongoDuplicateKeyError;
  if (mongoErr.code === 11000) {
    sendError(res, 409, 'You have already booked this event with this email.');
    return;
  }

  console.error('Unhandled error:', err);
  sendError(res, 500, 'Internal server error.');
}
