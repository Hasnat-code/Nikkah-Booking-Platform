import { NextFunction, Request, Response } from 'express';
import { applicationService } from '../services/application.service';

export const applicationsController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const application = await applicationService.createApplication(req.body, req.user);
      res.status(201).json({ success: true, data: { application } });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const applications = await applicationService.listApplications(req.user!, status);
      res.status(200).json({ success: true, data: { applications } });
    } catch (err) {
      next(err);
    }
  },

  async trackByCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await applicationService.trackByCode(req.params.code);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await applicationService.getByIdForActor(req.params.id, req.user!);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const application = await applicationService.updateApplication(
        req.params.id,
        req.body,
        req.user!
      );
      res.status(200).json({ success: true, data: { application } });
    } catch (err) {
      next(err);
    }
  },

  async review(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { decision, reason } = req.body as {
        decision: 'approve' | 'reject' | 'request_changes';
        reason?: string;
      };
      const application = await applicationService.reviewApplication(
        req.params.id,
        decision,
        reason,
        req.user!
      );
      res.status(200).json({ success: true, data: { application } });
    } catch (err) {
      next(err);
    }
  },

  async reschedule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const application = await applicationService.rescheduleApplication(
        req.params.id,
        req.body,
        req.user!
      );
      res.status(200).json({ success: true, data: { application } });
    } catch (err) {
      next(err);
    }
  },

  async updateCeremonyStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { action, reason } = req.body as {
        action: 'arrived' | 'conducted' | 'no_show' | 'cancel';
        reason?: string;
      };
      const application = await applicationService.updateCeremonyStatus(
        req.params.id,
        action,
        reason,
        req.user!
      );
      res.status(200).json({ success: true, data: { application } });
    } catch (err) {
      next(err);
    }
  }
};
