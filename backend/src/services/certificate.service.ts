import mongoose from 'mongoose';
import { ApplicationModel } from '../models/Application.model';
import { CertificateModel } from '../models/Certificate.model';
import { readPrivateFile, savePrivateFile } from '../integrations/storage/storage.service';
import { AuthenticatedUser } from '../types/express';
import { AppError } from '../utils/AppError';
import { transitionApplicationStatus } from './application.service';
import { notificationService } from './notification.service';

export const certificateService = {
  async uploadCertificate(
    applicationId: string,
    file: Express.Multer.File | undefined,
    actor: AuthenticatedUser
  ) {
    const app = await ApplicationModel.findById(applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (!['NikahConducted', 'CertificatePending', 'CertificateUploaded'].includes(app.status)) {
      throw new AppError(
        400,
        `Certificate upload is not allowed while status is ${app.status}.`,
        'INVALID_CERTIFICATE_STAGE'
      );
    }

    if (!file) {
      throw new AppError(400, 'Certificate file is required.', 'MISSING_FILE');
    }

    const stored = await savePrivateFile(
      `certificates/${app.applicationCode}`,
      file.originalname,
      file.buffer,
      file.mimetype
    );

    const cert = await CertificateModel.findOneAndUpdate(
      { applicationId: app._id },
      {
        $set: {
          fileKey: stored.fileKey,
          receivedDate: new Date(),
          uploadedAt: new Date(),
          uploadedBy: new mongoose.Types.ObjectId(actor.id),
          verifiedAt: new Date(),
          status: 'Uploaded'
        }
      },
      { new: true, upsert: true }
    );

    if (app.status === 'NikahConducted') {
      await transitionApplicationStatus(
        app,
        'CertificatePending',
        actor,
        'Certificate record opened.'
      );
    }
    if (app.status === 'CertificatePending') {
      await transitionApplicationStatus(
        app,
        'CertificateUploaded',
        actor,
        'Mosque staff uploaded the official Nikah registration certificate.'
      );
    }

    await notificationService.dispatchAll({
      applicationId: app._id,
      applicationCode: app.applicationCode,
      email: app.email,
      phone: app.mobileNumber,
      templateKey: 'certificate_uploaded',
      subject: `Nikah Registration Certificate Ready (${app.applicationCode})`,
      message: `Your verified Nikah registration certificate for ${app.applicationCode} is ready for download in the Track Application portal.`,
      n8nEvent: 'certificate.uploaded',
      payload: { certificateId: cert._id.toString() }
    });

    return { application: app, certificate: cert };
  },

  async downloadCertificate(applicationId: string, actor: AuthenticatedUser) {
    const app = await ApplicationModel.findById(applicationId);
    if (!app) {
      throw new AppError(404, 'Application not found.', 'APPLICATION_NOT_FOUND');
    }

    if (actor.role === 'Applicant') {
      const owns =
        app.applicantUserId?.toString() === actor.id ||
        app.email.toLowerCase() === actor.email.toLowerCase();
      if (!owns) {
        throw new AppError(403, 'You may only download your own certificate.', 'FORBIDDEN');
      }
    }

    const cert = await CertificateModel.findOne({ applicationId: app._id });
    if (!cert) {
      throw new AppError(404, 'Certificate has not been uploaded yet.', 'CERTIFICATE_NOT_FOUND');
    }

    const buffer = await readPrivateFile(cert.fileKey);

    if (cert.status !== 'Delivered') {
      cert.status = 'Delivered';
      cert.deliveredAt = new Date();
      await cert.save();
    }

    if (app.status === 'CertificateUploaded') {
      await transitionApplicationStatus(
        app,
        'Completed',
        actor,
        'Applicant downloaded the verified Nikah registration certificate.'
      );
    }

    return {
      buffer,
      filename: `Nikah_Certificate_${app.applicationCode}.pdf`,
      applicationStatus: app.status
    };
  }
};
