import { describe, expect, it } from 'vitest';
import { chatwootClient } from '../../src/integrations/chatwoot/chatwoot.client';
import { n8nClient } from '../../src/integrations/n8n/n8n.client';
import { vchatClient } from '../../src/integrations/vchat/vchat.client';
import { sendTransactionalEmail } from '../../src/integrations/email/email.client';

describe('Isolated External Integration Adapters (Mock Mode)', () => {
  it('returns typed mock success objects when API keys are omitted', async () => {
    const cw = await chatwootClient.createEscalationConversation({
      contact: { name: 'Visitor', phone: '0300-1112233' },
      applicationCode: 'GJM-2026-1001',
      userQuestion: 'Can we book 10 days ahead?',
      conversationSummary: 'Escalated question.'
    });
    expect(cw.ok).toBe(true);
    expect(cw.mocked).toBe(true);
    expect(cw.conversationId).toBeTruthy();

    const n8n = await n8nClient.triggerEvent('application.submitted', {
      applicationCode: 'GJM-2026-1001'
    });
    expect(n8n.ok).toBe(true);
    expect(n8n.mocked).toBe(true);
    expect(n8n.event).toBe('application.submitted');

    const vc = await vchatClient.sendTemplateMessage({
      to: '0300-1112233',
      templateName: 'nikah_reminder_7d',
      parameters: ['GJM-2026-1001']
    });
    expect(vc.ok).toBe(true);
    expect(vc.mocked).toBe(true);

    const em = await sendTransactionalEmail({
      to: 'applicant@example.pk',
      subject: 'Nikah Update',
      text: 'Application received.'
    });
    expect(em.ok).toBe(true);
    expect(em.mocked).toBe(true);
  });
});
