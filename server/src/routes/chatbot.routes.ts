import { Router } from 'express';
import { chatbotController } from '../controllers/chatbot.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  chatbotAskSchema,
  chatbotEscalateSchema,
  createFaqSchema
} from '../validators/chatbot.validator';

export const faqRouter = Router();
faqRouter.get('/', chatbotController.listFaqs);
faqRouter.post('/', authenticate, requireRoles('SuperAdmin', 'SupportAdmin'), validate(createFaqSchema), chatbotController.createFaq);

const chatbotRouter = Router();
chatbotRouter.post('/ask', validate(chatbotAskSchema), chatbotController.ask);
chatbotRouter.post('/escalate', validate(chatbotEscalateSchema), chatbotController.escalate);
chatbotRouter.get('/escalations', authenticate, requireRoles('SuperAdmin', 'SupportAdmin'), chatbotController.listEscalations);
chatbotRouter.patch('/escalations/:id/resolve', authenticate, requireRoles('SuperAdmin', 'SupportAdmin'), chatbotController.resolveEscalation);

export default chatbotRouter;
