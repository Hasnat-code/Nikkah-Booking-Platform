import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { env } from '../config/env';
import { ApplicationModel, IApplication } from '../models/Application.model';
import { ReceiptModel } from '../models/Receipt.model';
import { savePrivateFile, readPrivateFile } from '../integrations/storage/storage.service';
import { AuthenticatedUser } from '../types/express';
import { AppError } from '../utils/AppError';
import { maskCnic } from '../utils/cnic';

interface QrTokenPayload {
  typ: 'GJM_GATE_PASS';
  rec: string;
  code: string;
}

function signQrToken(receiptNumber: string, applicationCode: string): string {
  // Never store any CNIC digits inside QR tokens.
  return jwt.sign(
    {
      typ: 'GJM_GATE_PASS',
      rec: receiptNumber,
      code: applicationCode
    } satisfies QrTokenPayload,
    env.QR_SIGNING_SECRET,
    { noTimestamp: false }
  );
}

async function buildReceiptPdfBuffer(
  app: IApplication,
  receiptNumber: string,
  qrToken: string,
  amountPkr: number
): Promise<Buffer> {
  const qrPngBuffer = await QRCode.toBuffer(qrToken, {
    type: 'png',
    width: 180,
    margin: 1
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('Grand Jame Masjid Bahria Town Lahore', { align: 'left' });
    doc.fontSize(12).text('Official Nikah Booking Receipt & Gate Pass', { align: 'left' });
    doc.moveDown(1);

    doc.fontSize(11).text(`Receipt Number: ${receiptNumber}`);
    doc.text(`Application Code: ${app.applicationCode}`);
    doc.text(`Applicant Name: ${app.applicantName} (${maskCnic(app.cnic)})`);
    doc.text(`Couple: ${app.groomName} & ${app.brideName}`);
    doc.text(`Ceremony Date: ${app.slotDate}`);
    doc.text(`Ceremony Slot: ${app.slotStartTime} - ${app.slotEndTime}`);
    doc.text(`Approved Guests: ${app.guestCount}`);
    doc.text(`Booking Fee Verified: Rs. ${amountPkr}`);
    doc.moveDown(1);

    doc.image(qrPngBuffer, { width: 140 });
    doc.moveDown(0.5);
    doc
      .fontSize(9)
      .text(
        'Security Notice: QR token encodes booking reference only (zero CNIC digits). Gate entry follows Bahria Town security policy.'
      );

    doc.end();
  });
}

export const receiptService = {
  async issueForApplication(app: IApplication, issuedByUserId: string, amountPkr = 1000) {
    const existing = await ReceiptModel.findOne({ applicationId: app._id });
    if (existing) return existing;

    const receiptNumber = `REF-${Date.now().toString().slice(-6)}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;
    const qrToken = signQrToken(receiptNumber, app.applicationCode);
    const pdfBuffer = await buildReceiptPdfBuffer(app, receiptNumber, qrToken, amountPkr);
    const stored = await savePrivateFile(
      'receipts',
      `${app.applicationCode}-${receiptNumber}.pdf`,
      pdfBuffer,
      'application/pdf'
    );

    return ReceiptModel.create({
      applicationId: app._id,
      receiptNumber,
      pdfFileKey: stored.fileKey,
      qrToken,
      issuedAt: new Date(),
      issuedBy: new mongoose.Types.ObjectId(issuedByUserId)
    });
  },

  async getReceiptPdfForActor(applicationId: string, actor: AuthenticatedUser) {
    const app = await ApplicationModel.findById(applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (actor.role === 'Applicant') {
      const owns =
        app.applicantUserId?.toString() === actor.id ||
        app.email.toLowerCase() === actor.email.toLowerCase();
      if (!owns) {
        throw new AppError(403, 'You may only download your own receipt.', 'FORBIDDEN');
      }
    }

    if (actor.role === 'SecurityReception') {
      throw new AppError(
        403,
        'Security reception uses QR verification only.',
        'FORBIDDEN'
      );
    }

    const receipt = await ReceiptModel.findOne({ applicationId: app._id });
    if (!receipt) {
      throw new AppError(404, 'Receipt has not been issued yet.', 'RECEIPT_NOT_FOUND');
    }

    const buffer = await readPrivateFile(receipt.pdfFileKey);
    return {
      buffer,
      filename: `${app.applicationCode}-${receipt.receiptNumber}.pdf`,
      receipt
    };
  },

  async verifyQrToken(qrToken: string) {
    let decoded: QrTokenPayload;
    try {
      decoded = jwt.verify(qrToken, env.QR_SIGNING_SECRET) as QrTokenPayload;
    } catch {
      throw new AppError(401, 'Invalid or tampered QR gate pass token.', 'INVALID_QR_TOKEN');
    }

    if (decoded.typ !== 'GJM_GATE_PASS') {
      throw new AppError(401, 'Invalid QR token payload.', 'INVALID_QR_TOKEN');
    }

    const receipt = await ReceiptModel.findOne({ qrToken });
    if (!receipt) {
      throw new AppError(404, 'Booking receipt record not found.', 'RECEIPT_NOT_FOUND');
    }

    const app = await ApplicationModel.findById(receipt.applicationId);
    if (!app) {
      throw new AppError(404, 'Application record not found.', 'APPLICATION_NOT_FOUND');
    }

    const isCancelledOrInvalid = ['Rejected', 'Cancelled', 'Expired', 'NoShow'].includes(
      app.status
    );

    // Return strictly minimal non-sensitive arrival verification data (zero CNICs, zero proofs).
    return {
      valid: !isCancelledOrInvalid,
      receiptNumber: receipt.receiptNumber,
      applicationCode: app.applicationCode,
      applicantName: app.applicantName,
      slotDate: app.slotDate,
      slotStartTime: app.slotStartTime,
      slotEndTime: app.slotEndTime,
      guestCount: app.guestCount,
      status: app.status
    };
  }
};
