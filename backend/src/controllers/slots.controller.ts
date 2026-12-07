import { NextFunction, Request, Response } from 'express';
import { BlockedSlotModel } from '../models/BlockedSlot.model';
import { slotService } from '../services/slot.service';

export const slotsController = {
  async getAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const date = String(req.query.date);
      const data = await slotService.getAvailability(date);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async listBlocked(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filter = req.query.date ? { date: String(req.query.date) } : {};
      const blocks = await BlockedSlotModel.find(filter).sort({ date: 1, startTime: 1 });
      res.status(200).json({ success: true, data: { blocks } });
    } catch (err) {
      next(err);
    }
  },

  async blockSlot(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const block = await slotService.blockSlot({
        ...req.body,
        createdBy: req.user!.id
      });
      res.status(201).json({ success: true, data: { block } });
    } catch (err) {
      next(err);
    }
  },

  async unblockSlot(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await slotService.unblockSlot(req.params.id);
      res.status(200).json({ success: true, data: { unblocked: true } });
    } catch (err) {
      next(err);
    }
  }
};
