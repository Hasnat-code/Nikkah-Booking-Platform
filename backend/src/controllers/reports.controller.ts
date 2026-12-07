import { NextFunction, Request, Response } from 'express';
import { reportService } from '../services/report.service';

export const reportsController = {
  async summary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const startDate = req.query.startDate ? String(req.query.startDate) : undefined;
      const endDate = req.query.endDate ? String(req.query.endDate) : undefined;
      const summary = await reportService.getSummary(startDate, endDate);
      res.status(200).json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  },

  async exportReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const format = req.query.format === 'pdf' ? 'pdf' : 'csv';
      const startDate = req.query.startDate ? String(req.query.startDate) : undefined;
      const endDate = req.query.endDate ? String(req.query.endDate) : undefined;
      const { buffer, contentType, filename } = await reportService.exportReport(
        format,
        req.user!,
        startDate,
        endDate
      );
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.status(200).send(buffer);
    } catch (err) {
      next(err);
    }
  },

  async auditByApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const history = await reportService.getAuditLogs(req.params.applicationId);
      res.status(200).json({ success: true, data: { history } });
    } catch (err) {
      next(err);
    }
  }
};
