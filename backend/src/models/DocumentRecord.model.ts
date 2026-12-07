import mongoose, { Document, Schema } from 'mongoose';
import {
  DOCUMENT_PERSON_ROLES,
  DOCUMENT_STATUSES,
  DocumentPersonRole,
  DocumentStatus
} from '../types/enums';

export interface IDocumentAccessLog {
  actorId: mongoose.Types.ObjectId;
  actorRole: string;
  action: string;
  accessedAt: Date;
  ip?: string;
}

export interface IDocumentRecord extends Document {
  _id: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  personRole: DocumentPersonRole;
  frontFileKey?: string;
  backFileKey?: string;
  status: DocumentStatus;
  reviewerId?: mongoose.Types.ObjectId | null;
  reviewedAt?: Date | null;
  rejectionReason?: string;
  accessLogs: IDocumentAccessLog[];
  createdAt: Date;
  updatedAt: Date;
}

const AccessLogSchema = new Schema<IDocumentAccessLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    accessedAt: { type: Date, default: Date.now },
    ip: { type: String }
  },
  { _id: false }
);

const DocumentRecordSchema = new Schema<IDocumentRecord>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
    personRole: { type: String, enum: DOCUMENT_PERSON_ROLES, required: true },
    frontFileKey: { type: String, default: '' },
    backFileKey: { type: String, default: '' },
    status: { type: String, enum: DOCUMENT_STATUSES, default: 'Missing', index: true },
    reviewerId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
    accessLogs: { type: [AccessLogSchema], default: [] }
  },
  { timestamps: true, collection: 'documents' }
);

DocumentRecordSchema.index({ applicationId: 1, personRole: 1 }, { unique: true });

export const DocumentRecordModel = mongoose.model<IDocumentRecord>(
  'DocumentRecord',
  DocumentRecordSchema
);
