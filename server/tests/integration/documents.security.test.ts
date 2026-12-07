import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { DocumentRecordModel } from '../../src/models/DocumentRecord.model';
import { PaymentModel } from '../../src/models/Payment.model';
import { DOCUMENT_PERSON_ROLES } from '../../src/types/enums';
import { buildValidApplicationPayload, createTestUserAndToken } from '../setup';

describe('8-CNIC Document Security, MIME/Size Checks & Audit Logging', () => {
  it('validates MIME/size, blocks unauthorized signed URL access, and logs DocumentAdmin views', async () => {
    const applicant = await createTestUserAndToken('Applicant');
    const stranger = await createTestUserAndToken('Applicant', 'stranger@example.pk');
    const bookingAdmin = await createTestUserAndToken('BookingAdmin');
    const financeAdmin = await createTestUserAndToken('FinanceAdmin');
    const documentAdmin = await createTestUserAndToken('DocumentAdmin');

    const createRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(buildValidApplicationPayload({ email: applicant.user.email }));
    const appId = createRes.body.data.application._id as string;

    await request(app)
      .post(`/api/v1/applications/${appId}/review`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .send({ decision: 'approve' });

    await request(app)
      .post(`/api/v1/payments/${appId}/cash`)
      .set('Authorization', `Bearer ${financeAdmin.token}`)
      .send({});

    // Reject unsupported MIME type.
    const badMimeRes = await request(app)
      .post(`/api/v1/documents/${appId}/Groom`)
      .set('Authorization', `Bearer ${applicant.token}`)
      .attach('front', Buffer.from('script-bytes'), {
        filename: 'bad.exe',
        contentType: 'application/x-msdownload'
      });
    expect(badMimeRes.status).toBe(400);

    // Reject oversized file (>5 MB).
    const bigBuffer = Buffer.alloc(5 * 1024 * 1024 + 512, 1);
    const bigRes = await request(app)
      .post(`/api/v1/documents/${appId}/Groom`)
      .set('Authorization', `Bearer ${applicant.token}`)
      .attach('front', bigBuffer, {
        filename: 'huge.jpg',
        contentType: 'image/jpeg'
      });
    expect(bigRes.status).toBe(413);

    // Upload all 8 CNIC slots cleanly.
    for (const role of DOCUMENT_PERSON_ROLES) {
      const upRes = await request(app)
        .post(`/api/v1/documents/${appId}/${role}`)
        .set('Authorization', `Bearer ${applicant.token}`)
        .attach('front', Buffer.from(`cnic-front-${role}`), {
          filename: `${role}_front.jpg`,
          contentType: 'image/jpeg'
        });
      expect(upRes.status).toBe(200);
    }

    const docs = await DocumentRecordModel.find({ applicationId: appId });
    const firstDocId = docs[0]._id.toString();

    // Unauthorized stranger and BookingAdmin receive 403 on signed URL.
    const strangerRes = await request(app)
      .get(`/api/v1/documents/${firstDocId}/signed-url`)
      .set('Authorization', `Bearer ${stranger.token}`);
    expect(strangerRes.status).toBe(403);

    const bookingDocRes = await request(app)
      .get(`/api/v1/documents/${firstDocId}/signed-url`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`);
    expect(bookingDocRes.status).toBe(403);

    // Authorized DocumentAdmin gets signed URL and writes an audit entry.
    const adminSignedRes = await request(app)
      .get(`/api/v1/documents/${firstDocId}/signed-url`)
      .set('Authorization', `Bearer ${documentAdmin.token}`);
    expect(adminSignedRes.status).toBe(200);
    expect(adminSignedRes.body.data.url).toContain('/api/v1/documents/file?token=');

    const updatedDoc = await DocumentRecordModel.findById(firstDocId);
    expect(updatedDoc!.accessLogs).toHaveLength(1);
    expect(updatedDoc!.accessLogs[0].actorRole).toBe('DocumentAdmin');

    // Verify all 8 docs -> ReadyForNikah.
    for (const doc of docs) {
      const revRes = await request(app)
        .post(`/api/v1/documents/${doc._id.toString()}/review`)
        .set('Authorization', `Bearer ${documentAdmin.token}`)
        .send({ decision: 'Verified' });
      expect(revRes.status).toBe(200);
    }

    const appAfterRes = await request(app)
      .get(`/api/v1/applications/${appId}`)
      .set('Authorization', `Bearer ${documentAdmin.token}`);
    expect(appAfterRes.body.data.application.status).toBe('ReadyForNikah');
    expect(await PaymentModel.countDocuments({ applicationId: appId })).toBe(1);
  });
});
