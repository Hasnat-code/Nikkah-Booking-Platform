import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { ApplicationHistoryModel } from '../../src/models/ApplicationHistory.model';
import { buildValidApplicationPayload, createTestUserAndToken, futureDateStr } from '../setup';

describe('Reports Summary & Audited CSV Export', () => {
  it('returns accurate date-range summary and writes an audit history log on CSV export', async () => {
    const applicant = await createTestUserAndToken('Applicant');
    const superAdmin = await createTestUserAndToken('SuperAdmin');
    const slotDate = futureDateStr(24);

    await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .send(
        buildValidApplicationPayload({
          slotDate,
          slotStartTime: '11:00',
          email: applicant.user.email
        })
      );

    const summaryRes = await request(app)
      .get(`/api/v1/reports/summary?startDate=${slotDate}&endDate=${slotDate}`)
      .set('Authorization', `Bearer ${superAdmin.token}`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.totalApplications).toBe(1);
    expect(summaryRes.body.data.statusCounts.PendingApproval).toBe(1);

    const exportRes = await request(app)
      .get('/api/v1/reports/export?format=csv')
      .set('Authorization', `Bearer ${superAdmin.token}`);
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/csv');
    expect(exportRes.text).toContain('ApplicationCode');
    expect(exportRes.text).toContain('Hamza Tariq');

    const auditEntry = await ApplicationHistoryModel.findOne({
      fromStatus: 'REPORT',
      toStatus: 'EXPORTED'
    });
    expect(auditEntry).toBeTruthy();
    expect(auditEntry!.actorRole).toBe('SuperAdmin');
  });
});
