import mongoose from 'mongoose';
import { ApplicationModel } from '../models/Application.model';
import { DocumentRecordModel } from '../models/DocumentRecord.model';
import {
  generatePrivateSignedUrl,
  readPrivateFile,
  savePrivateFile,
  verifySignedFileToken
} from '../integrations/storage/storage.service';
import { AuthenticatedUser } from '../types/express';
import { DocumentPersonRole } from '../types/enums';
import { AppError } from '../utils/AppError';
import { recordHistory, transitionApplicationStatus } from './application.service';
import { notificationService } from './notification.service';

export const documentService = {
  async listForApplication(applicationId: string, actor: AuthenticatedUser) {
    const app = await ApplicationModel.findById(applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (actor.role === 'Applicant') {
      const owns =
        app.applicantUserId?.toString() === actor.id ||
        app.email.toLowerCase() === actor.email.toLowerCase();
      if (!owns) {
        throw new AppError(403, 'You may only view documents for your own application.', 'FORBIDDEN');
      }
    }

    return DocumentRecordModel.find({ applicationId: app._id }).sort({ personRole: 1 });
  },

  async uploadPersonDocument(
    applicationId: string,
    personRole: DocumentPersonRole,
    files: { front?: Express.Multer.File[]; back?: Express.Multer.File[]; file?: Express.Multer.File[] },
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
        throw new AppError(403, 'You may only upload documents for your own application.', 'FORBIDDEN');
      }
    }

    const frontFile = files.front?.[0] || files.file?.[0];
    const backFile = files.back?.[0];

    if (!frontFile) {
      throw new AppError(400, 'At least one CNIC scan file (front or file) is required.', 'MISSING_FILE');
    }

    const frontStored = await savePrivateFile(
      `cnic/${app.applicationCode}/${personRole}`,
      frontFile.originalname,
      frontFile.buffer,
      frontFile.mimetype
    );

    let backKey = '';
    if (backFile) {
      const backStored = await savePrivateFile(
        `cnic/${app.applicationCode}/${personRole}`,
        backFile.originalname,
        backFile.buffer,
        backFile.mimetype
      );
      backKey = backStored.fileKey;
    }

    const doc = await DocumentRecordModel.findOneAndUpdate(
      { applicationId: app._id, personRole },
      {
        $set: {
          frontFileKey: frontStored.fileKey,
          ...(backKey ? { backFileKey: backKey } : {}),
          status: 'Uploaded',
          rejectionReason: ''
        }
      },
      { new: true, upsert: true }
    );

    if (app.status === 'ConfirmedDocumentsPending') {
      const allUploaded = await DocumentRecordModel.find({ applicationId: app._id });
      if (allUploaded.every((d) => d.status === 'Uploaded' || d.status === 'Verified')) {
        await transitionApplicationStatus(
          app,
          'DocumentsUnderReview',
          actor,
          'All eight CNIC copies uploaded for Document Admin verification.'
        );
      }
    }

    await recordHistory({
      applicationId: app._id,
      fromStatus: app.status,
      toStatus: app.status,
      actorId: actor.id,
      actorRole: actor.role,
      reason: `Uploaded CNIC copy for ${personRole}.`
    });

    return doc;
  },

  async reviewDocument(
    documentId: string,
    decision: 'Verified' | 'Rejected',
    reason: string | undefined,
    actor: AuthenticatedUser
  ) {
    const doc = await DocumentRecordModel.findById(documentId);
    if (!doc) {
      throw new AppError(404, 'Document record not found.', 'DOCUMENT_NOT_FOUND');
    }

    const app = await ApplicationModel.findById(doc.applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    doc.status = decision;
    doc.reviewerId = new mongoose.Types.ObjectId(actor.id);
    doc.reviewedAt = new Date();
    doc.rejectionReason =
      decision === 'Rejected' ? reason || 'Scan unclear. Upload a clear CNIC copy.' : '';
    await doc.save();

    if (decision === 'Rejected') {
      if (app.status === 'DocumentsUnderReview') {
        await transitionApplicationStatus(
          app,
          'ConfirmedDocumentsPending',
          actor,
          `CNIC rejected for ${doc.personRole}: ${doc.rejectionReason}`
        );
      } else {
        await recordHistory({
          applicationId: app._id,
          fromStatus: app.status,
          toStatus: app.status,
          actorId: actor.id,
          actorRole: actor.role,
          reason: `CNIC rejected for ${doc.personRole}: ${doc.rejectionReason}`
        });
      }

      await notificationService.dispatchAll({
        applicationId: app._id,
        applicationCode: app.applicationCode,
        email: app.email,
        phone: app.mobileNumber,
        templateKey: 'documents_rejected',
        subject: `CNIC Re-upload Needed (${app.applicationCode})`,
        message: `Document Admin rejected ${doc.personRole} CNIC for ${app.applicationCode}: ${doc.rejectionReason}`,
        n8nEvent: 'documents.rejected',
        payload: { personRole: doc.personRole, reason: doc.rejectionReason }
      });
    } else {
      const allDocs = await DocumentRecordModel.find({ applicationId: app._id });
      const allVerified = allDocs.length >= 8 && allDocs.every((d) => d.status === 'Verified');
      if (allVerified && ['ConfirmedDocumentsPending', 'DocumentsUnderReview'].includes(app.status)) {
        await transitionApplicationStatus(
          app,
          'ReadyForNikah',
          actor,
          'All eight CNIC documents verified. Application marked Ready for Nikah.'
        );
      } else {
        await recordHistory({
          applicationId: app._id,
          fromStatus: app.status,
          toStatus: app.status,
          actorId: actor.id,
          actorRole: actor.role,
          reason: `Verified CNIC document for ${doc.personRole}.`
        });
      }
    }

    return { document: doc, applicationStatus: app.status };
  },

  async getSignedUrl(
    documentId: string,
    side: 'front' | 'back',
    actor: AuthenticatedUser,
    ip?: string
  ) {
    const doc = await DocumentRecordModel.findById(documentId);
    if (!doc) {
      throw new AppError(404, 'Document record not found.', 'DOCUMENT_NOT_FOUND');
    }

    const app = await ApplicationModel.findById(doc.applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (actor.role === 'Applicant') {
      const owns =
        app.applicantUserId?.toString() === actor.id ||
        app.email.toLowerCase() === actor.email.toLowerCase();
      if (!owns) {
        throw new AppError(403, 'Unauthorized document access.', 'FORBIDDEN');
      }
    } else if (!['SuperAdmin', 'DocumentAdmin'].includes(actor.role)) {
      throw new AppError(
        403,
        `Role ${actor.role} cannot view private CNIC scans.`,
        'FORBIDDEN'
      );
    }

    const fileKey = side === 'back' && doc.backFileKey ? doc.backFileKey : doc.frontFileKey;
    if (!fileKey) {
      throw new AppError(404, 'No uploaded file for this CNIC slot.', 'FILE_NOT_FOUND');
    }

    // Write audit access log on every signed URL request.
    doc.accessLogs.push({
      actorId: new mongoose.Types.ObjectId(actor.id),
      actorRole: actor.role,
      action: `SIGNED_URL_${side.toUpperCase()}`,
      accessedAt: new Date(),
      ip
    });
    await doc.save();

    await recordHistory({
      applicationId: app._id,
      fromStatus: app.status,
      toStatus: app.status,
      actorId: actor.id,
      actorRole: actor.role,
      reason: `Viewed ${doc.personRole} CNIC (${side}) via short-lived signed URL.`
    });

    return generatePrivateSignedUrl(fileKey, '/api/v1/documents/file', 300);
  },

  async streamBySignedToken(token: string): Promise<Buffer> {
    const { fileKey } = verifySignedFileToken(token);
    return readPrivateFile(fileKey);
  }
};
