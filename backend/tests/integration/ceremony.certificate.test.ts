import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { DocumentRecordModel } from '../../src/models/DocumentRecord.model';
import { buildValidApplicationPayload, createTestUserAndToken } from '../setup';

describe('Ceremony Arrival, Nikah Conducted & Certificate Delivery', () => {
  it('transitions ReadyForNikah -> arrived -> NikahConducted -> CertificatePending -> CertificateUploaded -> Completed', async () => {
    const applicant = await createTestUserAndToken('Applicant');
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

    const docs = await DocumentRecordModel.find({ applicationId: appId });
    for (const doc of docs) {
      await request(app)
        .post(`/api/v1/documents/${doc._id.toString()}/review`)
        .set('Authorization', `Bearer ${documentAdmin.token}`)
        .send({ decision: 'Verified' });
    }

    const arrivedRes = await request(app)
      .post(`/api/v1/applications/${appId}/ceremony-status`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .send({ action: 'arrived' });
    expect(arrivedRes.status).toBe(200);
    expect(arrivedRes.body.data.application.arrivedAt).toBeTruthy();

    const conductedRes = await request(app)
      .post(`/api/v1/applications/${appId}/ceremony-status`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .send({ action: 'conducted' });
    expect(conductedRes.status).toBe(200);
    expect(conductedRes.body.data.application.status).toBe('CertificatePending');

    const certUploadRes = await request(app)
      .post(`/api/v1/certificates/${appId}/upload`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .attach('certificate', Buffer.from('%PDF-1.4 fake cert'), {
        filename: 'certificate.pdf',
        contentType: 'application/pdf'
      });
    expect(certUploadRes.status).toBe(200);
    expect(certUploadRes.body.data.application.status).toBe('CertificateUploaded');

    const certDownloadRes = await request(app)
      .get(`/api/v1/certificates/${appId}/download`)
      .set('Authorization', `Bearer ${applicant.token}`);
    expect(certDownloadRes.status).toBe(200);
    expect(certDownloadRes.headers['x-application-status']).toBe('Completed');

    const finalRes = await request(app)
      .get(`/api/v1/applications/${appId}`)
      .set('Authorization', `Bearer ${applicant.token}`);
    expect(finalRes.body.data.application.status).toBe('Completed');
  });
});
