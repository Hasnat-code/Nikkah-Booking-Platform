import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import {
  buildValidApplicationPayload,
  createTestUserAndToken,
  futureDateStr
} from '../setup';

describe('Concurrency Double-Booking Protection', () => {
  it('allows exactly one 201 and returns 409 conflict on parallel booking of identical date and 30-min slot', async () => {
    const userA = await createTestUserAndToken('Applicant', 'usera@example.pk');
    const userB = await createTestUserAndToken('Applicant', 'userb@example.pk');
    const slotDate = futureDateStr(25);
    const slotStartTime = '10:30';

    const [resA, resB] = await Promise.all([
      request(app)
        .post('/api/v1/applications')
        .set('Authorization', `Bearer ${userA.token}`)
        .send(
          buildValidApplicationPayload({
            slotDate,
            slotStartTime,
            email: userA.user.email
          })
        ),
      request(app)
        .post('/api/v1/applications')
        .set('Authorization', `Bearer ${userB.token}`)
        .send(
          buildValidApplicationPayload({
            slotDate,
            slotStartTime,
            email: userB.user.email,
            cnic: '35202-9998887-3'
          })
        )
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
  });
});
