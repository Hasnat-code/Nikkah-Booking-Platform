import { NextFunction, Request, Response } from 'express';
import { getIntegrationsConfig } from '../config/integrations';
import { chatwootClient } from '../integrations/chatwoot/chatwoot.client';
import { n8nClient } from '../integrations/n8n/n8n.client';
import { vchatClient } from '../integrations/vchat/vchat.client';
import { sendTransactionalEmail } from '../integrations/email/email.client';
import { AppError } from '../utils/AppError';

export const integrationsController = {
  async getStatus(_req: Request, res: Response): Promise<void> {
    const cfg = getIntegrationsConfig();
    res.status(200).json({
      success: true,
      data: {
        mockMode: cfg.mockMode,
        providers: {
          chatwoot: {
            enabled: cfg.chatwoot.enabled,
            configured: cfg.chatwoot.configured,
            baseUrl: cfg.chatwoot.baseUrl
          },
          n8n: {
            enabled: cfg.n8n.enabled,
            configured: cfg.n8n.configured,
            baseUrl: cfg.n8n.baseUrl
          },
          vchat: {
            enabled: cfg.vchat.enabled,
            configured: cfg.vchat.configured,
            apiBaseUrl: cfg.vchat.apiBaseUrl
          },
          llm: {
            enabled: cfg.llm.enabled,
            configured: cfg.llm.configured,
            model: cfg.llm.model
          },
          email: {
            enabled: cfg.email.enabled,
            configured: cfg.email.configured,
            from: cfg.email.from
          },
          storage: {
            driver: cfg.storage.driver
          }
        }
      }
    });
  },

  async testProvider(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const provider = req.params.provider.toLowerCase();
      if (provider === 'chatwoot') {
        const result = await chatwootClient.upsertContact({
          name: 'Bahria Desk Integration Test',
          email: 'test@grandjamiamasjid.pk'
        });
        res.status(200).json({ success: true, data: { provider, result } });
        return;
      }
      if (provider === 'n8n') {
        const result = await n8nClient.triggerEvent('application.submitted', {
          test: true,
          source: 'admin-dashboard'
        });
        res.status(200).json({ success: true, data: { provider, result } });
        return;
      }
      if (provider === 'vchat') {
        const result = await vchatClient.sendSessionMessage({
          to: '0300-0000000',
          message: 'Grand Jame Masjid integration test message.'
        });
        res.status(200).json({ success: true, data: { provider, result } });
        return;
      }
      if (provider === 'email') {
        const result = await sendTransactionalEmail({
          to: 'test@grandjamiamasjid.pk',
          subject: 'Integration Test',
          text: 'Grand Jame Masjid email integration test.'
        });
        res.status(200).json({ success: true, data: { provider, result } });
        return;
      }

      throw new AppError(400, `Unknown integration provider: ${provider}`, 'UNKNOWN_PROVIDER');
    } catch (err) {
      next(err);
    }
  }
};
