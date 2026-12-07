import { NextFunction, Request, Response } from 'express';
import { documentService } from '../services/document.service';
import { DocumentPersonRole } from '../types/enums';
import { AppError } from '../utils/AppError';

export const documentsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const documents = await documentService.listForApplication(
        req.params.applicationId,
        req.user!
      );
      res.status(200).json({ success: true, data: { documents } });
    } catch (err) {
      next(err);
    }
  },

  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const files = (req.files || {}) as {
        front?: Express.Multer.File[];
        back?: Express.Multer.File[];
        file?: Express.Multer.File[];
      };
      if (!files.front && !files.file && req.file) {
        files.file = [req.file];
      }
      const document = await documentService.uploadPersonDocument(
        req.params.applicationId,
        req.params.personRole as DocumentPersonRole,
        files,
        req.user!
      );
      res.status(200).json({ success: true, data: { document } });
    } catch (err) {
      next(err);
    }
  },

  async review(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await documentService.reviewDocument(
        req.params.documentId,
        req.body.decision,
        req.body.reason,
        req.user!
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getSignedUrl(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const side = req.query.side === 'back' ? 'back' : 'front';
      const data = await documentService.getSignedUrl(
        req.params.documentId,
        side,
        req.user!,
        req.ip
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async downloadBySignedToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token = String(req.query.token || '');
      if (!token) {
        throw new AppError(401, 'Signed access token is required.', 'MISSING_FILE_TOKEN');
      }
      const buffer = await documentService.streamBySignedToken(token);
      res.setHeader('Content-Type', 'application/octet-stream');
      res.status(200).send(buffer);
    } catch (err) {
      next(err);
    }
  }
};
