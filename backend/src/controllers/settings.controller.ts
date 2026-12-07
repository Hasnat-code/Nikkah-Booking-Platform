import { NextFunction, Request, Response } from 'express';
import { AdminSettingsModel } from '../models/AdminSettings.model';
import { getOrCreateSettings } from '../services/slot.service';

export const settingsController = {
  async get(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const settings = await getOrCreateSettings();
      res.status(200).json({ success: true, data: { settings } });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const existing = await getOrCreateSettings();
      const updated = await AdminSettingsModel.findByIdAndUpdate(
        existing._id,
        { $set: req.body },
        { new: true }
      );
      res.status(200).json({ success: true, data: { settings: updated } });
    } catch (err) {
      next(err);
    }
  }
};
