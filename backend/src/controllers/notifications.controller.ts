import { NextFunction, Request, Response } from 'express';
import { notificationService } from '../services/notification.service';

export const notificationsController = {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const notifications = await notificationService.list(100);
      res.status(200).json({ success: true, data: { notifications } });
    } catch (err) {
      next(err);
    }
  },

  async retry(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const notification = await notificationService.retry(req.params.id);
      res.status(200).json({ success: true, data: { notification } });
    } catch (err) {
      next(err);
    }
  }
};
