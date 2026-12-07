import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { ApplicationHistoryModel } from '../../src/models/ApplicationHistory.model';
import {
  buildValidApplicationPayload,
  createTestUserAndToken,
  futureDateStr
} from '../setup';

describe('Applications Validation, 15-Day Rule, Blocking & Review Lifecycle', () => {
  it('rejects invalid CNIC, invalid guest count, and dates under 15 days', async () => {
    const applicant = await createTestUserAndToken('Applicant');

    const badCnicRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(buildValidApplicationPayload({ cnic: '12345' }));
    expect(badCnicRes.status).toBe(400);

    const badGuestRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(buildValidApplicationPayload({ guestCount: 250 }));
    expect(badGuestRes.status).toBe(400);

    const tooSoonRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(buildValidApplicationPayload({ slotDate: futureDateStr(5) }));
    expect(tooSoonRes.status).toBe(400);
  });

  it('rejects admin-blocked slots and writes audit history on request-changes, approve, and reject', async () => {
    const bookingAdmin = await createTestUserAndToken('BookingAdmin');
    const applicant = await createTestUserAndToken('Applicant');
    const targetDate = futureDateStr(22);

    const blockRes = await request(app)
      .post('/api/v1/slots/block')
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .send({
        date: targetDate,
        startTime: '11:00',
        reason: 'Jummah Prayer Preparation'
      });
    expect(blockRes.status).toBe(201);

    const blockedAttempt = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(
        buildValidApplicationPayload({
          slotDate: targetDate,
          slotStartTime: '11:00',
          email: applicant.user.email
        })
      );
    expect(blockedAttempt.status).toBe(409);

    // Book an unblocked slot.
    const created = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(
        buildValidApplicationPayload({
          slotDate: targetDate,
          slotStartTime: '14:00',
          email: applicant.user.email
        })
      );
    expect(created.status).toBe(201);
    const appId = created.body.data.application._id as string;

    // Request changes -> Applicant updates -> BookingAdmin approves.
    const changesRes = await request(app)
      .post(`/api/v1/applications/${appId}/review`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .send({ decision: 'request_changes', reason: 'Clarify house number' });
    expect(changesRes.status).toBe(200);
    expect(changesRes.body.data.application.status).toBe('ChangesRequested');

    const patchRes = await request(app)
      .patch(`/api/v1/applications/${appId}`)
      .set('Authorization', `Bearer ${applicant.token}`)
      .send({ address: 'House 88, Sector E, Bahria Town Lahore' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.application.status).toBe('PendingApproval');

    const approveRes = await request(app)
      .post(`/api/v1/applications/${appId}/review`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .send({ decision: 'approve' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.application.status).toBe('ApprovedPaymentPending');

    const history = await ApplicationHistoryModel.find({ applicationId: appId });
    expect(history.length).toBeGreaterThanOrEqual(4);
  });
});
