import { NextFunction, Request, Response } from 'express';
import { ReceiptModel } from '../models/Receipt.model';
import { receiptService } from '../services/receipt.service';

export const receiptsController = {
  async getMeta(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const receipt = await ReceiptModel.findOne({ applicationId: req.params.applicationId });
      res.status(200).json({ success: true, data: { receipt } });
    } catch (err) {
      next(err);
    }
  },

  async downloadPdf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { buffer, filename } = await receiptService.getReceiptPdfForActor(
        req.params.applicationId,
        req.user!
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.status(200).send(buffer);
    } catch (err) {
      next(err);
    }
  },

  async verifyQr(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await receiptService.verifyQrToken(req.params.qrToken);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
};
