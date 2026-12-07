import crypto from 'crypto';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { ApplicationModel } from '../../src/models/Application.model';
import { ChatEscalationModel } from '../../src/models/ChatEscalation.model';
import { NotificationModel } from '../../src/models/Notification.model';
import { SlotModel } from '../../src/models/Slot.model';
import { futureDateStr } from '../setup';

describe('Signed Webhooks for Chatwoot, n8n, and vChat', () => {
  beforeEach(() => {
    process.env.CHATWOOT_WEBHOOK_SECRET = 'cw_test_secret_123456';
    process.env.N8N_CALLBACK_SECRET = 'n8n_test_secret_123456';
    process.env.VCHAT_WEBHOOK_VERIFY_TOKEN = 'vchat_verify_token_123';
    process.env.VCHAT_WEBHOOK_SECRET = 'vchat_webhook_secret_123';
  });

  afterEach(() => {
    delete process.env.CHATWOOT_WEBHOOK_SECRET;
    delete process.env.N8N_CALLBACK_SECRET;
    delete process.env.VCHAT_WEBHOOK_VERIFY_TOKEN;
    delete process.env.VCHAT_WEBHOOK_SECRET;
  });

  it('verifies valid Chatwoot HMAC signatures and rejects invalid ones', async () => {
    const esc = await ChatEscalationModel.create({
      userQuestion: 'Need 10-day exception',
      chatwootConversationId: 'cw-9001',
      status: 'Open'
    });

    const payload = JSON.stringify({
      event: 'conversation_status_changed',
      conversation: { id: 'cw-9001', status: 'resolved' },
      content: 'Resolved by Support Admin.'
    });

    const badRes = await request(app)
      .post('/api/v1/integrations/chatwoot/webhook')
      .set('Content-Type', 'application/json')
      .set('x-chatwoot-signature', 'invalid_sig')
      .send(payload);
    expect(badRes.status).toBe(401);

    const validSig = crypto
      .createHmac('sha256', process.env.CHATWOOT_WEBHOOK_SECRET!)
      .update(Buffer.from(payload))
      .digest('hex');

    const okRes = await request(app)
      .post('/api/v1/integrations/chatwoot/webhook')
      .set('Content-Type', 'application/json')
      .set('x-chatwoot-signature', validSig)
      .send(payload);
    expect(okRes.status).toBe(200);

    const updated = await ChatEscalationModel.findById(esc._id);
    expect(updated!.status).toBe('Resolved');
  });

  it('validates n8n callback secret and triggers scheduled Nikah reminders', async () => {
    const slotDate = futureDateStr(7);
    const slot = await SlotModel.create({
      date: slotDate,
      startTime: '10:00',
      endTime: '10:30',
      status: 'Confirmed'
    });
    await ApplicationModel.create({
      applicationCode: 'GJM-2026-2001',
      applicantName: 'Saad Abdullah',
      cnic: '35202-6152438-7',
      address: 'House 210, Sector B, Bahria Town',
      residencyType: 'Resident',
      guestCount: 40,
      slotDate,
      slotStartTime: '10:00',
      slotEndTime: '10:30',
      slotId: slot._id,
      mobileNumber: '0301-7728194',
      email: 'saad@example.pk',
      brideName: 'Maryam Khalid',
      groomName: 'Saad Abdullah',
      brideMaritalStatus: 'Unmarried',
      groomMaritalStatus: 'Unmarried',
      digitalSignature: 'Saad Abdullah',
      digitalConsentAccepted: true,
      policyVersion: '2026.1',
      consentTimestamp: new Date(),
      status: 'ReadyForNikah'
    });

    const badN8n = await request(app)
      .post('/api/v1/integrations/n8n/callback')
      .set('x-n8n-callback-secret', 'wrong-secret')
      .send({ action: 'trigger_reminder', reminderWindow: '7d' });
    expect(badN8n.status).toBe(403);

    const okN8n = await request(app)
      .post('/api/v1/integrations/n8n/callback')
      .set('x-n8n-callback-secret', process.env.N8N_CALLBACK_SECRET!)
      .send({ action: 'trigger_reminder', reminderWindow: '7d' });
    expect(okN8n.status).toBe(200);
    expect(okN8n.body.dispatched).toBe(1);

    const logs = await NotificationModel.find({ channel: 'n8n' });
    expect(logs).toHaveLength(1);
  });

  it('verifies vChat GET challenge and POST HMAC delivery status updates', async () => {
    const badVerify = await request(app).get(
      '/api/v1/integrations/vchat/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=abc'
    );
    expect(badVerify.status).toBe(403);

    const okVerify = await request(app).get(
      `/api/v1/integrations/vchat/webhook?hub.mode=subscribe&hub.verify_token=${process.env.VCHAT_WEBHOOK_VERIFY_TOKEN}&hub.challenge=challenge_ok`
    );
    expect(okVerify.status).toBe(200);
    expect(okVerify.text).toBe('challenge_ok');

    const notif = await NotificationModel.create({
      channel: 'whatsapp',
      recipient: '0300-1112233',
      templateKey: 'application_submitted',
      status: 'Queued',
      providerMessageId: 'vchat-msg-999'
    });

    const payload = JSON.stringify({ messageId: 'vchat-msg-999', status: 'delivered' });

    const badPost = await request(app)
      .post('/api/v1/integrations/vchat/webhook')
      .set('Content-Type', 'application/json')
      .set('x-vchat-signature', 'bad')
      .send(payload);
    expect(badPost.status).toBe(401);

    const sig = crypto
      .createHmac('sha256', process.env.VCHAT_WEBHOOK_SECRET!)
      .update(Buffer.from(payload))
      .digest('hex');

    const okPost = await request(app)
      .post('/api/v1/integrations/vchat/webhook')
      .set('Content-Type', 'application/json')
      .set('x-vchat-signature', sig)
      .send(payload);
    expect(okPost.status).toBe(200);

    const updated = await NotificationModel.findById(notif._id);
    expect(updated!.status).toBe('Sent');
  });
});
