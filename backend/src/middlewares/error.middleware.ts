import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details
      }
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        details: err.issues
      }
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    res.status(status).json({
      success: false,
      error: {
        code: err.code,
        message:
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Uploaded file exceeds the 5 MB size limit.'
            : err.message
      }
    });
    return;
  }

  const mongoErr = err as { code?: number; message?: string };
  if (mongoErr && mongoErr.code === 11000) {
    res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE_CONFLICT',
        message: 'Resource already exists or slot is already reserved.'
      }
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message
    }
  });
}
