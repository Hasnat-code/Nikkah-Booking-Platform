import { afterAll, afterEach, beforeAll } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { AdminSettingsModel } from '../src/models/AdminSettings.model';
import { SlotModel } from '../src/models/Slot.model';
import { UserModel } from '../src/models/User.model';
import { issueTokens } from '../src/services/auth.service';
import { UserRole } from '../src/types/enums';
import { encryptCnic, maskCnic } from '../src/utils/cnic';

process.env.NODE_ENV = 'test';
process.env.INTEGRATION_MOCK_MODE = 'true';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
  await SlotModel.syncIndexes();
  await AdminSettingsModel.create({});
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
  await AdminSettingsModel.create({});
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

export function futureDateStr(daysAhead: number): string {
  const dt = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

export async function createTestUserAndToken(
  role: UserRole = 'Applicant',
  email = `${role.toLowerCase()}-${Date.now()}@example.pk`
) {
  const passwordHash = await bcrypt.hash('Password@123', 10);
  const cnic = '35202-1234567-1';
  const user = await UserModel.create({
    fullName: `Test ${role}`,
    email: email.toLowerCase(),
    phone: '0300-1234567',
    cnicEncrypted: encryptCnic(cnic),
    cnicMasked: maskCnic(cnic),
    passwordHash,
    role,
    isActive: true
  });
  const tokens = issueTokens(user);
  return { user, token: tokens.accessToken };
}

export function buildValidApplicationPayload(overrides: Record<string, unknown> = {}) {
  return {
    applicantName: 'Tariq Mahmood',
    cnic: '35202-7654321-1',
    address: 'House 25, Sector C, Bahria Town, Lahore',
    residencyType: 'Resident',
    guestCount: 35,
    slotDate: futureDateStr(20),
    slotStartTime: '10:00',
    mobileNumber: '0300-4182930',
    email: 'tariq@example.pk',
    brideName: 'Ayesha Khan',
    groomName: 'Hamza Tariq',
    brideMaritalStatus: 'Unmarried',
    groomMaritalStatus: 'Unmarried',
    recommendedBy: 'Sector Committee',
    digitalSignature: 'Tariq Mahmood',
    digitalConsentAccepted: true,
    ...overrides
  };
}
