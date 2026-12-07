import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { PaymentModel } from '../../src/models/Payment.model';
import { buildValidApplicationPayload, createTestUserAndToken } from '../setup';

describe('Auth & Strict 7-Role RBAC Boundaries', () => {
  it('registers an Applicant, logs in, and rejects unauthenticated or invalid JWT requests', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Bilal Mahmood',
      email: 'bilal@example.pk',
      phone: '0321-8492011',
      cnic: '35201-9283741-5',
      password: 'Password@123'
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.tokens.accessToken).toBeTruthy();

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'bilal@example.pk',
      password: 'Password@123'
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('Applicant');

    const noTokenRes = await request(app).get('/api/v1/auth/me');
    expect(noTokenRes.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badTokenRes.status).toBe(401);
  });

  it('enforces strict role boundaries across Applicant, BookingAdmin, and SecurityReception', async () => {
    const applicant = await createTestUserAndToken('Applicant');
    const bookingAdmin = await createTestUserAndToken('BookingAdmin');
    const security = await createTestUserAndToken('SecurityReception');

    const createRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(buildValidApplicationPayload({ email: applicant.user.email }));
    expect(createRes.status).toBe(201);
    const appId = createRes.body.data.application._id as string;

    // Applicant cannot approve applications.
    const appApproveRes = await request(app)
      .post(`/api/v1/applications/${appId}/review`)
      .set('Authorization', `Bearer ${applicant.token}`)
      .send({ decision: 'approve' });
    expect(appApproveRes.status).toBe(403);

    // BookingAdmin approves application.
    const adminApproveRes = await request(app)
      .post(`/api/v1/applications/${appId}/review`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`)
      .send({ decision: 'approve' });
    expect(adminApproveRes.status).toBe(200);

    // BookingAdmin cannot verify payments.
    const payment = await PaymentModel.findOne({ applicationId: appId });
    const bookingVerifyPayRes = await request(app)
      .post(`/api/v1/payments/${payment!._id.toString()}/verify`)
      .set('Authorization', `Bearer ${bookingAdmin.token}`);
    expect(bookingVerifyPayRes.status).toBe(403);

    // SecurityReception cannot access CNIC document endpoints or payment queues.
    const secDocsRes = await request(app)
      .get(`/api/v1/documents/${appId}`)
      .set('Authorization', `Bearer ${security.token}`);
    expect(secDocsRes.status).toBe(403);

    const secPayRes = await request(app)
      .get('/api/v1/payments')
      .set('Authorization', `Bearer ${security.token}`);
    expect(secPayRes.status).toBe(403);
  });
});
