import { Router } from 'express';
import { integrationsController } from '../controllers/integrations.controller';
import { handleChatwootWebhook } from '../integrations/chatwoot/chatwoot.webhook';
import { handleN8nCallback } from '../integrations/n8n/n8n.webhook';
import { handleVchatWebhook, verifyVchatWebhook } from '../integrations/vchat/vchat.webhook';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';

const router = Router();

router.get('/status', authenticate, requireRoles('SuperAdmin', 'SupportAdmin'), integrationsController.getStatus);
router.post('/test/:provider', authenticate, requireRoles('SuperAdmin'), integrationsController.testProvider);

router.post('/chatwoot/webhook', handleChatwootWebhook);
router.post('/n8n/callback', handleN8nCallback);
router.get('/vchat/webhook', verifyVchatWebhook);
router.post('/vchat/webhook', handleVchatWebhook);

export default router;
