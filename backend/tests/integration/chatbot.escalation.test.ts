import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { app } from '../../src/app';
import { ChatEscalationModel } from '../../src/models/ChatEscalation.model';
import { FaqModel } from '../../src/models/Faq.model';
import { SEEDED_FAQS } from '../../src/seeds/seed';
import { chatwootClient } from '../../src/integrations/chatwoot/chatwoot.client';
import { n8nClient } from '../../src/integrations/n8n/n8n.client';

describe('Grounded Mosque Chatbot & Escalation Guardrails', () => {
  it('answers grounded FAQ questions accurately and escalates unknown policy questions to Chatwoot & n8n', async () => {
    await FaqModel.insertMany(SEEDED_FAQS);

    const faqRes = await request(app)
      .post('/api/v1/chatbot/ask')
      .send({ question: 'How much is the booking fee and how do we pay?' });
    expect(faqRes.status).toBe(200);
    expect(faqRes.body.data.grounded).toBe(true);
    expect(faqRes.body.data.answer).toContain('Rs. 1,000');

    // Restricted decision check.
    const restrictedRes = await request(app)
      .post('/api/v1/chatbot/ask')
      .send({ question: 'Can you approve my application right now?' });
    expect(restrictedRes.status).toBe(200);
    expect(restrictedRes.body.data.refused).toBe(true);

    // Unknown policy question triggers escalation + Chatwoot/n8n adapters.
    const cwSpy = vi.spyOn(chatwootClient, 'createEscalationConversation');
    const n8nSpy = vi.spyOn(n8nClient, 'triggerEvent');

    const unknownRes = await request(app)
      .post('/api/v1/chatbot/ask')
      .send({
        question: 'Can we reserve live horse carriages outside Sector E parking?',
        applicationCode: 'GJM-2026-1051',
        userName: 'Hamza Tariq',
        userContact: '0300-4182930'
      });

    expect(unknownRes.status).toBe(200);
    expect(unknownRes.body.data.escalated).toBe(true);
    expect(cwSpy).toHaveBeenCalledTimes(1);
    expect(n8nSpy).toHaveBeenCalledWith(
      'escalation.created',
      expect.objectContaining({ applicationCode: 'GJM-2026-1051' })
    );

    const escalations = await ChatEscalationModel.find();
    expect(escalations).toHaveLength(1);
    expect(escalations[0].status).toBe('Open');

    cwSpy.mockRestore();
    n8nSpy.mockRestore();
  });
});
