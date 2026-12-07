import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import { AdminSettingsModel } from '../models/AdminSettings.model';
import { ApplicationModel } from '../models/Application.model';
import { ApplicationHistoryModel } from '../models/ApplicationHistory.model';
import { BlockedSlotModel } from '../models/BlockedSlot.model';
import { DocumentRecordModel } from '../models/DocumentRecord.model';
import { FaqModel } from '../models/Faq.model';
import { PaymentModel } from '../models/Payment.model';
import { SlotModel } from '../models/Slot.model';
import { UserModel } from '../models/User.model';
import { DOCUMENT_PERSON_ROLES, UserRole } from '../types/enums';
import { encryptCnic, maskCnic } from '../utils/cnic';

export const SEEDED_FAQS = [
  {
    category: 'Booking',
    questionEn: 'How many days ahead must we book a Nikah slot?',
    answerEn:
      'Book at least 15 days before your ceremony date. Each Nikah slot lasts 30 minutes.',
    questionUr: 'نکاح کا وقت کتنے دن پہلے بک کروانا ضروری ہے؟',
    answerUr: 'تقریب کی تاریخ سے کم از کم 15 دن پہلے بکنگ کروائیں۔ ہر سلاٹ 30 منٹ کا ہوتا ہے۔',
    sourceReference: 'Mosque Nikah Rule #2 & Booking Policy',
    version: '2026.1',
    isPublished: true
  },
  {
    category: 'Fees',
    questionEn: 'What is the official booking fee and how do we pay?',
    answerEn:
      'The official mosque booking fee is Rs. 1,000. After Booking Admin approves your application, pay via EasyPaisa, SadaPay, bank transfer, or cash at the mosque office, then upload your payment proof.',
    questionUr: 'نکاح بکنگ کی سرکاری فیس کتنی ہے اور کیسے ادا کریں؟',
    answerUr: 'مسجد کی سرکاری بکنگ فیس 1,000 روپے ہے۔ منظوری کے بعد ایزی پیسہ، سادہ پے، بینک ٹرانسفر یا مسجد دفتر میں نقد جمع کروا کر رسید اپ لوڈ کریں۔',
    sourceReference: 'Mosque Fee Policy',
    version: '2026.1',
    isPublished: true
  },
  {
    category: 'Documents',
    questionEn: 'Which eight CNIC copies are required before the Nikah?',
    answerEn:
      'Upload eight CNIC copies: four from the groom side (Groom, Father, Witness 1, Witness 2) and four from the bride side (Bride, Father or Wali, Witness 1, Witness 2). Bring original CNICs on ceremony day.',
    questionUr: 'نکاح سے پہلے کن آٹھ افراد کے شناختی کارڈ درکار ہیں؟',
    answerUr: 'چار دلہا کی طرف سے (دلہا، والد، گواہ 1، گواہ 2) اور چار دلہن کی طرف سے (دلہن، والد یا ولی، گواہ 1، گواہ 2)۔ تقریب کے دن اصل شناختی کارڈ ساتھ لائیں۔',
    sourceReference: 'Mosque Nikah Rule #4',
    version: '2026.1',
    isPublished: true
  },
  {
    category: 'Etiquette',
    questionEn: 'Are photography and videography allowed inside Grand Jame Masjid?',
    answerEn:
      'Joint photography and videography of the bride and groom are prohibited. Mosque staff permit limited photographs during Nikah document signing only.',
    questionUr: 'کیا مسجد کے اندر فوٹوگرافی اور ویڈیوگرافی کی اجازت ہے؟',
    answerUr: 'دلہا اور دلہن کی مشترکہ فوٹوگرافی اور ویڈیوگرافی منع ہے۔ دستخط کے وقت محدود تصاویر کی اجازت ہے۔',
    sourceReference: 'Mosque Nikah Rule #11',
    version: '2026.1',
    isPublished: true
  },
  {
    category: 'Etiquette',
    questionEn: 'Can families bring sweets, drinks, or flower petals into the hall?',
    answerEn:
      'No. Food, drinks, flowers, and any items that soil the mosque carpets are prohibited.',
    questionUr: 'کیا مسجد ہال میں مٹھائی، مشروبات یا پھول لانا جائز ہے؟',
    answerUr: 'نہیں۔ مسجد ہال میں کھانے پینے کی اشیاء، پھول یا گندگی پھیلانے والی چیزیں لانا منع ہے۔',
    sourceReference: 'Mosque Nikah Rule #12',
    version: '2026.1',
    isPublished: true
  },
  {
    category: 'Etiquette',
    questionEn: 'What dress code and seating rules apply inside the mosque?',
    answerEn:
      'Attendees wear modest clothing. Women cover their head and body. Separate seating serves men and women, and men stay away from the ladies section after the Nikah.',
    questionUr: 'مسجد میں لباس اور بیٹھنے کے کیا اصول ہیں؟',
    answerUr: 'شرکاء باوقار لباس پہنیں اور خواتین سر و جسم ڈھانپیں۔ مرد و خواتین کے لیے الگ انتظامات ہیں۔',
    sourceReference: 'Mosque Nikah Rules #5 & #7',
    version: '2026.1',
    isPublished: true
  },
  {
    category: 'Certificate',
    questionEn: 'When is the Nikah registration certificate ready?',
    answerEn:
      'Mosque staff upload the verified registration certificate to your tracking portal, usually within 3 to 4 working days after the ceremony.',
    questionUr: 'نکاح رجسٹریشن سرٹیفکیٹ کب ملتا ہے؟',
    answerUr: 'مسجد کا عملہ تقریب کے بعد عام طور پر 3 سے 4 کام کے دنوں میں تصدیق شدہ سرٹیفکیٹ اپ لوڈ کرتا ہے۔',
    sourceReference: 'Mosque Nikah Rule #13 & Certificate Policy',
    version: '2026.1',
    isPublished: true
  },
  {
    category: 'Security',
    questionEn: 'How does the QR gate receipt work at Bahria Town security?',
    answerEn:
      'Your QR receipt confirms your mosque booking reference, date, slot, and guest count with zero CNIC digits inside. Gate acceptance follows Bahria Town Lahore security authority policy.',
    questionUr: 'بحریہ ٹاؤن سیکیورٹی گیٹ پر کیو آر رسید کیسے کام کرتی ہے؟',
    answerUr: 'کیو آر رسید میں صرف بکنگ حوالہ، تاریخ، وقت اور مہمانوں کی تعداد درج ہوتی ہے اور اس میں شناختی کارڈ نمبر شامل نہیں ہوتا۔',
    sourceReference: 'Bahria Gate Security Policy',
    version: '2026.1',
    isPublished: true
  }
];

function futureDateStr(daysAhead: number): string {
  const dt = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

export async function seedDatabase(): Promise<void> {
  await AdminSettingsModel.findOneAndUpdate(
    {},
    {
      $setOnInsert: {
        bookingFeePkr: 1000,
        slotDurationMinutes: 30,
        minAdvanceDays: 15,
        holdDurationHours: 24,
        paymentDeadlineHours: 48,
        maxGuests: 100,
        operatingHoursStart: '09:00',
        operatingHoursEnd: '17:00',
        mosqueRulesVersion: '2026.1'
      }
    },
    { upsert: true, new: true }
  );

  const passwordHash = await bcrypt.hash('Password@123', 10);
  const usersToSeed: Array<{
    fullName: string;
    email: string;
    phone: string;
    cnic: string;
    role: UserRole;
  }> = [
    { fullName: 'Super Administrator', email: 'superadmin@grandjamiamasjid.pk', phone: '0300-1000001', cnic: '35202-1000001-1', role: 'SuperAdmin' },
    { fullName: 'Booking Administrator', email: 'booking@grandjamiamasjid.pk', phone: '0300-1000002', cnic: '35202-1000002-1', role: 'BookingAdmin' },
    { fullName: 'Finance Administrator', email: 'finance@grandjamiamasjid.pk', phone: '0300-1000003', cnic: '35202-1000003-1', role: 'FinanceAdmin' },
    { fullName: 'Document Administrator', email: 'documents@grandjamiamasjid.pk', phone: '0300-1000004', cnic: '35202-1000004-1', role: 'DocumentAdmin' },
    { fullName: 'Support Administrator', email: 'support@grandjamiamasjid.pk', phone: '0300-1000005', cnic: '35202-1000005-1', role: 'SupportAdmin' },
    { fullName: 'Security Reception', email: 'security@grandjamiamasjid.pk', phone: '0300-1000006', cnic: '35202-1000006-1', role: 'SecurityReception' },
    { fullName: 'Hamza Tariq', email: 'hamza.tariq@example.pk', phone: '0300-4182930', cnic: '35202-4819203-1', role: 'Applicant' }
  ];

  for (const u of usersToSeed) {
    await UserModel.findOneAndUpdate(
      { email: u.email },
      {
        $setOnInsert: {
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          cnicEncrypted: encryptCnic(u.cnic),
          cnicMasked: maskCnic(u.cnic),
          passwordHash,
          role: u.role,
          isActive: true
        }
      },
      { upsert: true }
    );
  }

  for (const faq of SEEDED_FAQS) {
    await FaqModel.findOneAndUpdate(
      { questionEn: faq.questionEn },
      { $setOnInsert: faq },
      { upsert: true }
    );
  }

  const superAdmin = await UserModel.findOne({ email: 'superadmin@grandjamiamasjid.pk' });
  const applicantUser = await UserModel.findOne({ email: 'hamza.tariq@example.pk' });

  const blockDate = futureDateStr(18);
  if (superAdmin) {
    const existingBlock = await BlockedSlotModel.findOne({ date: blockDate, startTime: '11:30' });
    if (!existingBlock) {
      await BlockedSlotModel.create({
        date: blockDate,
        startTime: '11:30',
        endTime: '12:00',
        fullDay: false,
        reason: 'Jummah Prayer Preparation',
        createdBy: superAdmin._id
      });
    }
  }

  const existingApp = await ApplicationModel.findOne({ applicationCode: 'GJM-2026-1051' });
  if (!existingApp && applicantUser) {
    const slotDate = futureDateStr(20);
    const slot = await SlotModel.create({
      date: slotDate,
      startTime: '10:30',
      endTime: '11:00',
      status: 'Held',
      heldUntil: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

    const app = await ApplicationModel.create({
      applicationCode: 'GJM-2026-1051',
      applicantUserId: applicantUser._id,
      applicantName: 'Hamza Tariq',
      cnic: '35202-4819203-1',
      address: 'House 142-B, Sector C, Jasmine Block, Bahria Town, Lahore',
      residencyType: 'Resident',
      guestCount: 35,
      slotDate,
      slotStartTime: '10:30',
      slotEndTime: '11:00',
      slotId: slot._id,
      mobileNumber: '0300-4182930',
      email: 'hamza.tariq@example.pk',
      brideName: 'Ayesha Siddiqa',
      groomName: 'Hamza Tariq',
      brideMaritalStatus: 'Unmarried',
      groomMaritalStatus: 'Unmarried',
      recommendedBy: 'Sector C Committee',
      digitalSignature: 'Hamza Tariq',
      digitalConsentAccepted: true,
      policyVersion: '2026.1',
      consentTimestamp: new Date(),
      status: 'PendingApproval'
    });

    slot.applicationId = app._id;
    await slot.save();

    await PaymentModel.create({
      applicationId: app._id,
      amount: 1000,
      status: 'Pending'
    });

    await DocumentRecordModel.insertMany(
      DOCUMENT_PERSON_ROLES.map((personRole) => ({
        applicationId: app._id,
        personRole,
        status: 'Missing'
      }))
    );

    await ApplicationHistoryModel.create({
      applicationId: app._id,
      fromStatus: 'Draft',
      toStatus: 'PendingApproval',
      actorId: applicantUser._id,
      actorRole: 'Applicant',
      reason: 'Seeded sample Nikah application.',
      timestamp: new Date()
    });
  }
}

if (require.main === module) {
  connectDatabase(env.MONGODB_URI)
    .then(() => seedDatabase())
    .then(async () => {
      // eslint-disable-next-line no-console
      console.log('Seed completed for Grand Jame Masjid Bahria Town Lahore.');
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (err) => {
      // eslint-disable-next-line no-console
      console.error('Seed failed:', err);
      await disconnectDatabase();
      process.exit(1);
    });
}
