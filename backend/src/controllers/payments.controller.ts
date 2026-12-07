import { NextFunction, Request, Response } from 'express';
import { PaymentModel } from '../models/Payment.model';
import { paymentService } from '../services/payment.service';

export const paymentsController = {
  async listQueue(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payments = await PaymentModel.find()
        .populate('applicationId', 'applicationCode applicantName groomName brideName slotDate slotStartTime status')
        .sort({ updatedAt: -1 });
      res.status(200).json({ success: true, data: { payments } });
    } catch (err) {
      next(err);
    }
  },

  async submitProof(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await paymentService.submitProof(
        req.params.applicationId,
        req.body,
        req.file,
        req.user!
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async verify(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await paymentService.verifyPayment(req.params.paymentId, req.user!);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async reject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await paymentService.rejectPayment(
        req.params.paymentId,
        req.body.reason,
        req.user!
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async recordCash(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await paymentService.recordCashPayment(
        req.params.applicationId,
        req.body.receiptNote,
        req.user!
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
};
