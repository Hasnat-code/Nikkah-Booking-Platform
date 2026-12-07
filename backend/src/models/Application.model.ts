import mongoose, { Document, Schema } from 'mongoose';
import {
  APPLICATION_STATUSES,
  ApplicationStatus,
  MARITAL_STATUSES,
  MaritalStatus,
  RESIDENCY_TYPES,
  ResidencyType
} from '../types/enums';

export interface IApplication extends Document {
  _id: mongoose.Types.ObjectId;
  applicationCode: string;
  applicantUserId?: mongoose.Types.ObjectId | null;
  applicantName: string;
  cnic: string;
  address: string;
  residencyType: ResidencyType;
  guestCount: number;
  slotDate: string;
  slotStartTime: string;
  slotEndTime: string;
  slotId: mongoose.Types.ObjectId;
  mobileNumber: string;
  email: string;
  brideName: string;
  groomName: string;
  brideMaritalStatus: MaritalStatus;
  groomMaritalStatus: MaritalStatus;
  recommendedBy?: string;
  digitalSignature: string;
  digitalConsentAccepted: boolean;
  policyVersion: string;
  consentTimestamp: Date;
  approvedBy?: mongoose.Types.ObjectId | null;
  status: ApplicationStatus;
  arrivedAt?: Date | null;
  conductedAt?: Date | null;
  internalNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
  {
    applicationCode: { type: String, required: true, unique: true, index: true },
    applicantUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    applicantName: { type: String, required: true, trim: true },
    cnic: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    residencyType: { type: String, enum: RESIDENCY_TYPES, required: true },
    guestCount: { type: Number, required: true, min: 1, max: 100 },
    slotDate: { type: String, required: true, index: true },
    slotStartTime: { type: String, required: true },
    slotEndTime: { type: String, required: true },
    slotId: { type: Schema.Types.ObjectId, ref: 'Slot', required: true, index: true },
    mobileNumber: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    brideName: { type: String, required: true, trim: true },
    groomName: { type: String, required: true, trim: true },
    brideMaritalStatus: { type: String, enum: MARITAL_STATUSES, required: true },
    groomMaritalStatus: { type: String, enum: MARITAL_STATUSES, required: true },
    recommendedBy: { type: String, trim: true, default: '' },
    digitalSignature: { type: String, required: true, trim: true },
    digitalConsentAccepted: { type: Boolean, required: true },
    policyVersion: { type: String, required: true, default: '2026.1' },
    consentTimestamp: { type: Date, required: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'PendingApproval', index: true },
    arrivedAt: { type: Date, default: null },
    conductedAt: { type: Date, default: null },
    internalNotes: { type: String, default: '' }
  },
  { timestamps: true }
);

ApplicationSchema.index({ slotDate: 1, status: 1 });

export const ApplicationModel = mongoose.model<IApplication>('Application', ApplicationSchema);
