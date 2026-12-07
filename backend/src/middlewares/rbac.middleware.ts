import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../types/enums';
import { AppError } from '../utils/AppError';

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication is required.', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          `Role ${req.user.role} cannot access this resource.`,
          'FORBIDDEN'
        )
      );
      return;
    }

    next();
  };
}
