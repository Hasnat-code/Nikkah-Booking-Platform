import crypto from 'crypto';
import { getIntegrationsConfig } from '../../config/integrations';

export type N8nEventName =
  | 'application.submitted'
  | 'application.approved'
  | 'payment.verified'
  | 'documents.rejected'
  | 'certificate.uploaded'
  | 'reminder.due'
  | 'escalation.created';

export interface N8nTriggerResult {
  ok: boolean;
  mocked: boolean;
  event: N8nEventName;
  deliveryId: string;
}

export const n8nClient = {
  async triggerEvent(
    event: N8nEventName,
    payload: Record<string, unknown>
  ): Promise<N8nTriggerResult> {
    const cfg = getIntegrationsConfig();
    const deliveryId = `n8n-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    const targetUrl =
      event === 'escalation.created'
        ? cfg.n8n.webhookEscalation || cfg.n8n.webhookBookingEvent
        : event === 'reminder.due'
          ? cfg.n8n.webhookReminderCron || cfg.n8n.webhookBookingEvent
          : cfg.n8n.webhookBookingEvent;

    if (!cfg.n8n.configured || !targetUrl || cfg.mockMode) {
      return {
        ok: true,
        mocked: true,
        event,
        deliveryId
      };
    }

    const bodyStr = JSON.stringify({
      event,
      deliveryId,
      timestamp: new Date().toISOString(),
      payload
    });

    const signature = cfg.n8n.callbackSecret
      ? crypto.createHmac('sha256', cfg.n8n.callbackSecret).update(bodyStr).digest('hex')
      : '';

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-N8N-API-KEY': cfg.n8n.apiKey,
        ...(signature ? { 'X-N8N-SIGNATURE': signature } : {})
      },
      body: bodyStr
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`n8n webhook trigger failed (${response.status}): ${text}`);
    }

    return {
      ok: true,
      mocked: false,
      event,
      deliveryId
    };
  }
};
