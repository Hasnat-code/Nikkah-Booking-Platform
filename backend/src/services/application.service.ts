import mongoose from 'mongoose';
import { withOptionalTransaction } from '../config/database';
import { ApplicationModel, IApplication } from '../models/Application.model';
import { ApplicationHistoryModel } from '../models/ApplicationHistory.model';
import { DocumentRecordModel } from '../models/DocumentRecord.model';
import { PaymentModel } from '../models/Payment.model';
import { AuthenticatedUser } from '../types/express';
import {
  ApplicationStatus,
  DOCUMENT_PERSON_ROLES,
  SLOT_RELEASING_STATUSES,
  UserRole
} from '../types/enums';
import { AppError } from '../utils/AppError';
import { getOrCreateSettings, slotService } from './slot.service';
import { notificationService } from './notification.service';

const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  Draft: ['PendingApproval', 'Cancelled'],
  PendingApproval: [
    'ApprovedPaymentPending',
    'ChangesRequested',
    'Rejected',
    'Cancelled',
    'Expired',
    'Rescheduled'
  ],
  ChangesRequested: ['PendingApproval', 'ApprovedPaymentPending', 'Rejected', 'Cancelled'],
  Rejected: [],
  ApprovedPaymentPending: [
    'PaymentProofSubmitted',
    'ConfirmedDocumentsPending',
    'Cancelled',
    'Expired',
    'Rescheduled'
  ],
  PaymentProofSubmitted: [
    'PaymentUnderReview',
    'ConfirmedDocumentsPending',
    'PaymentRejected',
    'Cancelled'
  ],
  PaymentUnderReview: ['ConfirmedDocumentsPending', 'PaymentRejected', 'Cancelled'],
  PaymentRejected: ['PaymentProofSubmitted', 'ConfirmedDocumentsPending', 'Cancelled', 'Expired'],
  ConfirmedDocumentsPending: [
    'DocumentsUnderReview',
    'ReadyForNikah',
    'Cancelled',
    'Rescheduled'
  ],
  DocumentsUnderReview: ['ReadyForNikah', 'ConfirmedDocumentsPending', 'Cancelled', 'Rescheduled'],
  ReadyForNikah: ['NikahConducted', 'CertificatePending', 'NoShow', 'Cancelled', 'Rescheduled'],
  NikahConducted: ['CertificatePending', 'CertificateUploaded', 'Completed'],
  CertificatePending: ['CertificateUploaded', 'Completed'],
  CertificateUploaded: ['Completed'],
  Completed: [],
  Cancelled: [],
  Expired: [],
  NoShow: [],
  Rescheduled: []
};

export function canTransitionStatus(
  from: ApplicationStatus,
  to: ApplicationStatus
): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export async function recordHistory(input: {
  applicationId: mongoose.Types.ObjectId | string;
  fromStatus: string;
  toStatus: string;
  actorId?: string | null;
  actorRole: string;
  reason?: string;
  metadata?: Record<string, unknown>;
  session?: mongoose.ClientSession | null;
}) {
  await ApplicationHistoryModel.create(
    [
      {
        applicationId: new mongoose.Types.ObjectId(String(input.applicationId)),
        fromStatus: input.fromStatus,
        toStatus: input.toStatus,
        actorId: input.actorId ? new mongoose.Types.ObjectId(input.actorId) : null,
        actorRole: input.actorRole,
        reason: input.reason || '',
        metadata: input.metadata || {},
        timestamp: new Date()
      }
    ],
    input.session ? { session: input.session } : undefined
  );
}

export async function transitionApplicationStatus(
  app: IApplication,
  toStatus: ApplicationStatus,
  actor: { id?: string | null; role: UserRole | 'System' },
  reason = '',
  metadata: Record<string, unknown> = {},
  session: mongoose.ClientSession | null = null
): Promise<IApplication> {
  const fromStatus = app.status;
  if (fromStatus !== toStatus && !canTransitionStatus(fromStatus, toStatus)) {
    throw new AppError(
      400,
      `Invalid application status transition from ${fromStatus} to ${toStatus}.`,
      'INVALID_STATE_TRANSITION'
    );
  }

  app.status = toStatus;
  await app.save({ session: session || undefined });

  if (SLOT_RELEASING_STATUSES.includes(toStatus)) {
    await slotService.releaseSlot(app.slotId, session);
  }

  await recordHistory({
    applicationId: app._id,
    fromStatus,
    toStatus,
    actorId: actor.id || null,
    actorRole: actor.role,
    reason,
    metadata,
    session
  });

  return app;
}

async function generateApplicationCode(): Promise<string> {
  const year = new Date().getUTCFullYear();
  const count = await ApplicationModel.countDocuments();
  const suffix = String(1001 + count + Math.floor(Math.random() * 900)).slice(0, 4);
  const candidate = `GJM-${year}-${suffix}`;
  const exists = await ApplicationModel.exists({ applicationCode: candidate });
  if (!exists) return candidate;
  return `GJM-${year}-${Date.now().toString().slice(-5)}`;
}

export const applicationService = {
  async createApplication(
    input: {
      applicantName: string;
      cnic: string;
      address: string;
      residencyType: 'Resident' | 'NonResident';
      guestCount: number;
      slotDate: string;
      slotStartTime: string;
      mobileNumber: string;
      email: string;
      brideName: string;
      groomName: string;
      brideMaritalStatus: 'Unmarried' | 'Divorced' | 'Widowed';
      groomMaritalStatus: 'Unmarried' | 'Divorced' | 'Widowed';
      recommendedBy?: string;
      digitalSignature: string;
      digitalConsentAccepted: boolean;
      exceptionOverride?: boolean;
      exceptionReason?: string;
    },
    actor: AuthenticatedUser | undefined
  ): Promise<IApplication> {
    const canOverride =
      actor?.role === 'SuperAdmin' || actor?.role === 'BookingAdmin';
    await slotService.assertAdvanceRule(
      input.slotDate,
      Boolean(canOverride),
      Boolean(input.exceptionOverride)
    );

    const settings = await getOrCreateSettings();
    if (input.guestCount > settings.maxGuests) {
      throw new AppError(
        400,
        `Guest count cannot exceed ${settings.maxGuests}.`,
        'MAX_GUESTS_EXCEEDED'
      );
    }

    const applicationCode = await generateApplicationCode();
    const appId = new mongoose.Types.ObjectId();

    const createdApp = await withOptionalTransaction(async (session) => {
      const slot = await slotService.holdSlot(
        input.slotDate,
        input.slotStartTime,
        appId,
        session
      );

      const [app] = await ApplicationModel.create(
        [
          {
            _id: appId,
            applicationCode,
            applicantUserId: actor ? new mongoose.Types.ObjectId(actor.id) : null,
            applicantName: input.applicantName,
            cnic: input.cnic,
            address: input.address,
            residencyType: input.residencyType,
            guestCount: input.guestCount,
            slotDate: slot.date,
            slotStartTime: slot.startTime,
            slotEndTime: slot.endTime,
            slotId: slot._id,
            mobileNumber: input.mobileNumber,
            email: input.email.toLowerCase(),
            brideName: input.brideName,
            groomName: input.groomName,
            brideMaritalStatus: input.brideMaritalStatus,
            groomMaritalStatus: input.groomMaritalStatus,
            recommendedBy: input.recommendedBy || '',
            digitalSignature: input.digitalSignature,
            digitalConsentAccepted: input.digitalConsentAccepted,
            policyVersion: settings.mosqueRulesVersion,
            consentTimestamp: new Date(),
            status: 'PendingApproval'
          }
        ],
        session ? { session } : undefined
      );

      await PaymentModel.create(
        [
          {
            applicationId: app._id,
            amount: settings.bookingFeePkr,
            status: 'Pending'
          }
        ],
        session ? { session } : undefined
      );

      await DocumentRecordModel.insertMany(
        DOCUMENT_PERSON_ROLES.map((personRole) => ({
          applicationId: app._id,
          personRole,
          status: 'Missing'
        })),
        session ? { session } : undefined
      );

      await recordHistory({
        applicationId: app._id,
        fromStatus: 'Draft',
        toStatus: 'PendingApproval',
        actorId: actor?.id || null,
        actorRole: actor?.role || 'Applicant',
        reason: input.exceptionOverride
          ? `Submitted with advance-rule exception: ${input.exceptionReason || 'Admin override'}`
          : 'Application submitted online. Slot placed on temporary hold.',
        session
      });

      return app;
    });

    await notificationService.dispatchAll({
      applicationId: createdApp._id,
      applicationCode: createdApp.applicationCode,
      email: createdApp.email,
      phone: createdApp.mobileNumber,
      templateKey: 'application_submitted',
      subject: `Nikah Application ${createdApp.applicationCode} Received`,
      message: `Application ${createdApp.applicationCode} for ${createdApp.slotDate} at ${createdApp.slotStartTime} is submitted and awaiting Booking Admin approval.`,
      n8nEvent: 'application.submitted',
      payload: {
        slotDate: createdApp.slotDate,
        slotStartTime: createdApp.slotStartTime,
        applicantName: createdApp.applicantName
      }
    });

    return createdApp;
  },

  async listApplications(actor: AuthenticatedUser, statusFilter?: string) {
    const query: Record<string, unknown> = {};
    if (actor.role === 'Applicant') {
      query.$or = [
        { applicantUserId: new mongoose.Types.ObjectId(actor.id) },
        { email: actor.email.toLowerCase() }
      ];
    }
    if (statusFilter) {
      query.status = statusFilter;
    }
    return ApplicationModel.find(query).sort({ createdAt: -1 });
  },

  async getByIdForActor(idOrCode: string, actor: AuthenticatedUser) {
    const app = mongoose.isValidObjectId(idOrCode)
      ? await ApplicationModel.findById(idOrCode)
      : await ApplicationModel.findOne({ applicationCode: idOrCode });

    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (actor.role === 'Applicant') {
      const owns =
        app.applicantUserId?.toString() === actor.id ||
        app.email.toLowerCase() === actor.email.toLowerCase();
      if (!owns) {
        throw new AppError(403, 'You may only access your own application.', 'FORBIDDEN');
      }
    }

    if (actor.role === 'SecurityReception') {
      throw new AppError(
        403,
        'Security reception can only verify receipts via QR gate verification.',
        'FORBIDDEN'
      );
    }

    const [payment, documents, history] = await Promise.all([
      PaymentModel.findOne({ applicationId: app._id }),
      DocumentRecordModel.find({ applicationId: app._id }),
      ApplicationHistoryModel.find({ applicationId: app._id }).sort({ timestamp: -1 })
    ]);

    return { application: app, payment, documents, history };
  },

  async trackByCode(code: string) {
    const app = await ApplicationModel.findOne({
      applicationCode: code.trim().toUpperCase()
    });
    if (!app) {
      throw new AppError(404, 'Application code not found.', 'APPLICATION_NOT_FOUND');
    }
    const [payment, documents, history] = await Promise.all([
      PaymentModel.findOne({ applicationId: app._id }).select('-proofFileKey'),
      DocumentRecordModel.find({ applicationId: app._id }).select(
        'personRole status rejectionReason updatedAt'
      ),
      ApplicationHistoryModel.find({ applicationId: app._id }).sort({ timestamp: -1 })
    ]);

    return {
      application: {
        _id: app._id,
        applicationCode: app.applicationCode,
        applicantName: app.applicantName,
        groomName: app.groomName,
        brideName: app.brideName,
        slotDate: app.slotDate,
        slotStartTime: app.slotStartTime,
        slotEndTime: app.slotEndTime,
        guestCount: app.guestCount,
        status: app.status
      },
      payment,
      documents,
      history
    };
  },

  async updateApplication(
    id: string,
    updates: {
      address?: string;
      guestCount?: number;
      mobileNumber?: string;
      recommendedBy?: string;
      internalNotes?: string;
    },
    actor: AuthenticatedUser
  ) {
    const app = await ApplicationModel.findById(id);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (actor.role === 'Applicant') {
      const owns =
        app.applicantUserId?.toString() === actor.id ||
        app.email.toLowerCase() === actor.email.toLowerCase();
      if (!owns) {
        throw new AppError(403, 'You may only update your own application.', 'FORBIDDEN');
      }
      if (!['PendingApproval', 'ChangesRequested', 'Draft'].includes(app.status)) {
        throw new AppError(
          400,
          'Applicant edits are allowed only before approval or when changes are requested.',
          'EDIT_LOCKED'
        );
      }
    }

    if (updates.address !== undefined) app.address = updates.address;
    if (updates.guestCount !== undefined) app.guestCount = updates.guestCount;
    if (updates.mobileNumber !== undefined) app.mobileNumber = updates.mobileNumber;
    if (updates.recommendedBy !== undefined) app.recommendedBy = updates.recommendedBy;
    if (updates.internalNotes !== undefined && actor.role !== 'Applicant') {
      app.internalNotes = updates.internalNotes;
    }

    if (app.status === 'ChangesRequested' && actor.role === 'Applicant') {
      await transitionApplicationStatus(
        app,
        'PendingApproval',
        actor,
        'Applicant resubmitted updated details.'
      );
    } else {
      await app.save();
    }

    return app;
  },

  async reviewApplication(
    id: string,
    decision: 'approve' | 'reject' | 'request_changes',
    reason: string | undefined,
    actor: AuthenticatedUser
  ) {
    const app = await ApplicationModel.findById(id);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    const targetStatus: ApplicationStatus =
      decision === 'approve'
        ? 'ApprovedPaymentPending'
        : decision === 'reject'
          ? 'Rejected'
          : 'ChangesRequested';

    if (decision === 'approve') {
      app.approvedBy = new mongoose.Types.ObjectId(actor.id);
    }

    await transitionApplicationStatus(
      app,
      targetStatus,
      actor,
      reason ||
        (decision === 'approve'
          ? 'Application approved. Proceed with Rs. 1,000 booking fee payment.'
          : decision === 'reject'
            ? 'Application rejected by Booking Admin.'
            : 'Booking Admin requested application corrections.')
    );

    await notificationService.dispatchAll({
      applicationId: app._id,
      applicationCode: app.applicationCode,
      email: app.email,
      phone: app.mobileNumber,
      templateKey: `application_${decision}`,
      subject: `Nikah Application ${app.applicationCode}: ${targetStatus}`,
      message:
        decision === 'approve'
          ? `Booking Admin approved ${app.applicationCode}. Pay Rs. 1,000 and upload proof to confirm your slot.`
          : decision === 'reject'
            ? `Application ${app.applicationCode} was rejected: ${reason || 'Policy check failed'}.`
            : `Changes requested for ${app.applicationCode}: ${reason || 'Review your details'}.`,
      n8nEvent: decision === 'approve' ? 'application.approved' : undefined,
      payload: { status: targetStatus, reason: reason || '' }
    });

    return app;
  },

  async rescheduleApplication(
    id: string,
    input: {
      slotDate: string;
      slotStartTime: string;
      reason?: string;
      exceptionOverride?: boolean;
    },
    actor: AuthenticatedUser
  ) {
    const app = await ApplicationModel.findById(id);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (actor.role === 'Applicant') {
      const owns =
        app.applicantUserId?.toString() === actor.id ||
        app.email.toLowerCase() === actor.email.toLowerCase();
      if (!owns) {
        throw new AppError(403, 'You may only reschedule your own application.', 'FORBIDDEN');
      }
    }

    const canOverride = actor.role === 'SuperAdmin' || actor.role === 'BookingAdmin';
    await slotService.assertAdvanceRule(
      input.slotDate,
      canOverride,
      Boolean(input.exceptionOverride)
    );

    const updatedApp = await withOptionalTransaction(async (session) => {
      const oldSlotId = app.slotId;
      // Claim the new slot before releasing the old slot.
      const newSlot = await slotService.holdSlot(
        input.slotDate,
        input.slotStartTime,
        app._id,
        session
      );

      if (
        ['ConfirmedDocumentsPending', 'DocumentsUnderReview', 'ReadyForNikah'].includes(
          app.status
        )
      ) {
        await slotService.confirmSlot(newSlot._id, session);
      }

      await slotService.releaseSlot(oldSlotId, session);

      const prevSlotLabel = `${app.slotDate} ${app.slotStartTime}`;
      app.slotId = newSlot._id;
      app.slotDate = newSlot.date;
      app.slotStartTime = newSlot.startTime;
      app.slotEndTime = newSlot.endTime;
      await app.save({ session: session || undefined });

      await recordHistory({
        applicationId: app._id,
        fromStatus: app.status,
        toStatus: app.status,
        actorId: actor.id,
        actorRole: actor.role,
        reason: input.reason || `Rescheduled from ${prevSlotLabel} to ${newSlot.date} ${newSlot.startTime}.`,
        metadata: { oldSlot: prevSlotLabel, newSlot: `${newSlot.date} ${newSlot.startTime}` },
        session
      });

      return app;
    });

    return updatedApp;
  },

  async updateCeremonyStatus(
    id: string,
    action: 'arrived' | 'conducted' | 'no_show' | 'cancel',
    reason: string | undefined,
    actor: AuthenticatedUser
  ) {
    const app = await ApplicationModel.findById(id);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (action === 'arrived') {
      app.arrivedAt = new Date();
      await app.save();
      await recordHistory({
        applicationId: app._id,
        fromStatus: app.status,
        toStatus: app.status,
        actorId: actor.id,
        actorRole: actor.role,
        reason: reason || 'Family arrival recorded at mosque reception.'
      });
      return app;
    }

    if (action === 'conducted') {
      app.conductedAt = new Date();
      await transitionApplicationStatus(
        app,
        'NikahConducted',
        actor,
        reason || 'Nikah conducted by authorized Khateeb.'
      );
      await transitionApplicationStatus(
        app,
        'CertificatePending',
        actor,
        'Registration certificate processing started.'
      );
      return app;
    }

    if (action === 'no_show') {
      return transitionApplicationStatus(
        app,
        'NoShow',
        actor,
        reason || 'Applicant did not arrive for scheduled ceremony.'
      );
    }

    return transitionApplicationStatus(
      app,
      'Cancelled',
      actor,
      reason || 'Application cancelled.'
    );
  }
};
