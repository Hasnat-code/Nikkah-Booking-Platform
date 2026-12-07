import { NextFunction, Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { AppError } from '../utils/AppError';

export const authController = {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.registerApplicant(req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.login(req.body);
      res.cookie('refreshToken', result.tokens.refreshToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async logout(_req: Request, res: Response): Promise<void> {
    res.clearCookie('refreshToken');
    res.status(200).json({ success: true, data: { loggedOut: true } });
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'Unauthorized.', 'UNAUTHORIZED');
      }
      const user = await authService.getMe(req.user.id);
      res.status(200).json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token =
        (req.body as { refreshToken?: string }).refreshToken ||
        (req.cookies?.refreshToken as string | undefined);
      if (!token) {
        throw new AppError(401, 'Refresh token is required.', 'UNAUTHORIZED');
      }
      const tokens = await authService.refresh(token);
      res.status(200).json({ success: true, data: { tokens } });
    } catch (err) {
      next(err);
    }
  }
};
