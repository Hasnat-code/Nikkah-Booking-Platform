import { NextFunction, Request, Response } from 'express';
import { chatbotService } from '../services/chatbot.service';

export const chatbotController = {
  async listFaqs(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const faqs = await chatbotService.listFaqs(false);
      res.status(200).json({ success: true, data: { faqs } });
    } catch (err) {
      next(err);
    }
  },

  async createFaq(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const faq = await chatbotService.createFaq(req.body);
      res.status(201).json({ success: true, data: { faq } });
    } catch (err) {
      next(err);
    }
  },

  async ask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const reply = await chatbotService.ask(req.body);
      res.status(200).json({ success: true, data: reply });
    } catch (err) {
      next(err);
    }
  },

  async escalate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const escalation = await chatbotService.escalate(req.body);
      res.status(201).json({ success: true, data: { escalation } });
    } catch (err) {
      next(err);
    }
  },

  async listEscalations(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const escalations = await chatbotService.listEscalations();
      res.status(200).json({ success: true, data: { escalations } });
    } catch (err) {
      next(err);
    }
  },

  async resolveEscalation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const escalation = await chatbotService.resolveEscalation(
        req.params.id,
        req.body?.resolutionNotes
      );
      res.status(200).json({ success: true, data: { escalation } });
    } catch (err) {
      next(err);
    }
  }
};
