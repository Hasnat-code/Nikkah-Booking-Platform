import mongoose, { Document, Schema } from 'mongoose';
import { CERTIFICATE_STATUSES, CertificateStatus } from '../types/enums';

export interface ICertificate extends Document {
  _id: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  fileKey: string;
  receivedDate?: Date | null;
  uploadedAt?: Date | null;
  uploadedBy?: mongoose.Types.ObjectId | null;
  verifiedAt?: Date | null;
  deliveredAt?: Date | null;
  status: CertificateStatus;
  createdAt: Date;
  updatedAt: Date;
}

const CertificateSchema = new Schema<ICertificate>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true, unique: true },
    fileKey: { type: String, required: true },
    receivedDate: { type: Date, default: null },
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    status: { type: String, enum: CERTIFICATE_STATUSES, default: 'Uploaded', index: true }
  },
  { timestamps: true }
);

export const CertificateModel = mongoose.model<ICertificate>('Certificate', CertificateSchema);
