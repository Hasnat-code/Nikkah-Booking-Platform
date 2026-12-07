import mongoose from 'mongoose';
import { withOptionalTransaction } from '../config/database';
import { ApplicationModel } from '../models/Application.model';
import { PaymentModel } from '../models/Payment.model';
import { savePrivateFile } from '../integrations/storage/storage.service';
import { AuthenticatedUser } from '../types/express';
import { PaymentMethod } from '../types/enums';
import { AppError } from '../utils/AppError';
import { transitionApplicationStatus } from './application.service';
import { notificationService } from './notification.service';
import { receiptService } from './receipt.service';
import { getOrCreateSettings, slotService } from './slot.service';

export const paymentService = {
  async submitProof(
    applicationId: string,
    input: { method: PaymentMethod; transactionRef: string },
    file: Express.Multer.File | undefined,
    actor: AuthenticatedUser
  ) {
    const app = await ApplicationModel.findById(applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (actor.role === 'Applicant') {
      const owns =
        app.applicantUserId?.toString() === actor.id ||
        app.email.toLowerCase() === actor.email.toLowerCase();
      if (!owns) {
        throw new AppError(403, 'You may only upload payment proof for your own application.', 'FORBIDDEN');
      }
    }

    if (!['ApprovedPaymentPending', 'PaymentRejected'].includes(app.status)) {
      throw new AppError(
        400,
        `Cannot upload payment proof while application status is ${app.status}.`,
        'INVALID_PAYMENT_STAGE'
      );
    }

    if (!file) {
      throw new AppError(400, 'Payment proof image or PDF is required.', 'MISSING_PROOF_FILE');
    }

    const stored = await savePrivateFile(
      `payments/${app.applicationCode}`,
      file.originalname,
      file.buffer,
      file.mimetype
    );

    const payment = await PaymentModel.findOneAndUpdate(
      { applicationId: app._id },
      {
        $set: {
          method: input.method,
          transactionRef: input.transactionRef,
          proofFileKey: stored.fileKey,
          status: 'Submitted',
          rejectionReason: ''
        }
      },
      { new: true, upsert: true }
    );

    await transitionApplicationStatus(
      app,
      'PaymentProofSubmitted',
      actor,
      `Submitted ${input.method} proof (${input.transactionRef}).`
    );

    return { application: app, payment };
  },

  async verifyPayment(paymentId: string, actor: AuthenticatedUser) {
    const payment = await PaymentModel.findById(paymentId);
    if (!payment) {
      throw new AppError(404, 'Payment record not found.', 'PAYMENT_NOT_FOUND');
    }

    const app = await ApplicationModel.findById(payment.applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (!['PaymentProofSubmitted', 'PaymentUnderReview'].includes(app.status)) {
      throw new AppError(
        400,
        `Payment verification is not allowed when status is ${app.status}.`,
        'INVALID_PAYMENT_STAGE'
      );
    }

    await withOptionalTransaction(async (session) => {
      payment.status = 'Verified';
      payment.reviewedBy = new mongoose.Types.ObjectId(actor.id);
      payment.reviewedAt = new Date();
      payment.rejectionReason = '';
      await payment.save({ session: session || undefined });

      await slotService.confirmSlot(app.slotId, session);
      await transitionApplicationStatus(
        app,
        'ConfirmedDocumentsPending',
        actor,
        `Finance Admin verified Rs. ${payment.amount} fee (${payment.transactionRef || payment.method}).`,
        {},
        session
      );
    });

    const receipt = await receiptService.issueForApplication(app, actor.id, payment.amount);

    await notificationService.dispatchAll({
      applicationId: app._id,
      applicationCode: app.applicationCode,
      email: app.email,
      phone: app.mobileNumber,
      templateKey: 'payment_verified',
      subject: `Payment Verified & Receipt Issued (${receipt.receiptNumber})`,
      message: `Finance Admin verified Rs. ${payment.amount} for ${app.applicationCode}. Receipt ${receipt.receiptNumber} is ready. Upload all 8 CNIC copies next.`,
      n8nEvent: 'payment.verified',
      payload: { receiptNumber: receipt.receiptNumber, amount: payment.amount }
    });

    return { application: app, payment, receipt };
  },

  async rejectPayment(paymentId: string, reason: string, actor: AuthenticatedUser) {
    const payment = await PaymentModel.findById(paymentId);
    if (!payment) {
      throw new AppError(404, 'Payment record not found.', 'PAYMENT_NOT_FOUND');
    }

    const app = await ApplicationModel.findById(payment.applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    payment.status = 'Rejected';
    payment.reviewedBy = new mongoose.Types.ObjectId(actor.id);
    payment.reviewedAt = new Date();
    payment.rejectionReason = reason;
    await payment.save();

    await transitionApplicationStatus(
      app,
      'PaymentRejected',
      actor,
      `Payment proof rejected: ${reason}`
    );

    return { application: app, payment };
  },

  async recordCashPayment(
    applicationId: string,
    receiptNote: string | undefined,
    actor: AuthenticatedUser
  ) {
    const app = await ApplicationModel.findById(applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    const settings = await getOrCreateSettings();
    const cashRef = `CASH-${Date.now().toString().slice(-6)}`;

    const payment = await withOptionalTransaction(async (session) => {
      const updated = await PaymentModel.findOneAndUpdate(
        { applicationId: app._id },
        {
          $set: {
            amount: settings.bookingFeePkr,
            method: 'Cash',
            transactionRef: cashRef,
            status: 'Verified',
            reviewedBy: new mongoose.Types.ObjectId(actor.id),
            reviewedAt: new Date(),
            rejectionReason: ''
          }
        },
        { new: true, upsert: true, session: session || undefined }
      );

      await slotService.confirmSlot(app.slotId, session);
      await transitionApplicationStatus(
        app,
        'ConfirmedDocumentsPending',
        actor,
        receiptNote || `Offline cash fee Rs. ${settings.bookingFeePkr} recorded (${cashRef}).`,
        {},
        session
      );
      return updated;
    });

    const receipt = await receiptService.issueForApplication(app, actor.id, payment.amount);
    return { application: app, payment, receipt };
  }
};
