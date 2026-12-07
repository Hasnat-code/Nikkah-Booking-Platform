import { NextFunction, Request, Response } from 'express';
import { certificateService } from '../services/certificate.service';

export const certificatesController = {
  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await certificateService.uploadCertificate(
        req.params.applicationId,
        req.file,
        req.user!
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async download(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { buffer, filename, applicationStatus } = await certificateService.downloadCertificate(
        req.params.applicationId,
        req.user!
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Application-Status', applicationStatus);
      res.status(200).send(buffer);
    } catch (err) {
      next(err);
    }
  }
};
