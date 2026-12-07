import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { PaymentModel } from '../../src/models/Payment.model';
import { buildValidApplicationPayload, createTestUserAndToken } from '../setup';

describe('Payments, PDF Receipt & Zero-CNIC QR Gate Verification', () => {
  it('verifies Rs. 1,000 proof by FinanceAdmin, issues PDF receipt & QR token without CNIC digits', async () => {
    const applicant = await createTestUserAndToken('Applicant');
    const bookingAdmin = await createTestUserAndToken('BookingAdmin');
    const financeAdmin = await createTestUserAndToken('FinanceAdmin');

    const createRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(
        buildValidApplicationPayload({
          cnic: '35202-4819203-1',
          email: applicant.user.email
        })
      );
    const appId = createRes.body.data.application._id as string;

    await request(app)
      .post(`/api/v1/applications/${appId}/review`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .send({ decision: 'approve' });

    const proofRes = await request(app)
      .post(`/api/v1/payments/${appId}/proof`)
      .set('Authorization', `Bearer ${applicant.token}`)
      .field('method', 'EasyPaisa')
      .field('transactionRef', 'EP-8821904')
      .attach('proof', Buffer.from('fake-image-bytes'), {
        filename: 'easypaisa.jpg',
        contentType: 'image/jpeg'
      });
    expect(proofRes.status).toBe(200);
    expect(proofRes.body.data.application.status).toBe('PaymentProofSubmitted');

    const payment = await PaymentModel.findOne({ applicationId: appId });
    const paymentId = payment!._id.toString();

    // Non-finance roles cannot verify payment.
    const forbiddenVerify = await request(app)
      .post(`/api/v1/payments/${paymentId}/verify`)
      .set('Authorization', `Bearer ${applicant.token}`);
    expect(forbiddenVerify.status).toBe(403);

    const verifyRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/verify`)
      .set('Authorization', `Bearer ${financeAdmin.token}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.application.status).toBe('ConfirmedDocumentsPending');

    const qrToken = verifyRes.body.data.receipt.qrToken as string;
    expect(qrToken).toBeTruthy();
    expect(qrToken).not.toContain('35202');
    expect(qrToken).not.toContain('4819203');

    const pdfRes = await request(app)
      .get(`/api/v1/receipts/${appId}/pdf`)
      .set('Authorization', `Bearer ${applicant.token}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    const gateRes = await request(app).get(`/api/v1/receipts/verify/${qrToken}`);
    expect(gateRes.status).toBe(200);
    expect(gateRes.body.data.valid).toBe(true);
    expect(gateRes.body.data.applicationCode).toBe(createRes.body.data.application.applicationCode);
    expect(JSON.stringify(gateRes.body.data)).not.toContain('35202-4819203-1');
  });
});
