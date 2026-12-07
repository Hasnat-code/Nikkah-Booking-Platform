import mongoose, { Document, Schema } from 'mongoose';

export interface IApplicationHistory extends Document {
  _id: mongoose.Types.ObjectId;
  applicationId?: mongoose.Types.ObjectId | null;
  fromStatus: string;
  toStatus: string;
  actorId?: mongoose.Types.ObjectId | null;
  actorRole: string;
  reason?: string;
  metadata?: Record<string, unknown>;
  timestamp: Date;
}

const ApplicationHistorySchema = new Schema<IApplicationHistory>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', default: null, index: true },
    fromStatus: { type: String, required: true },
    toStatus: { type: String, required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    actorRole: { type: String, required: true },
    reason: { type: String, default: '' },
    metadata: { type: Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now, index: true }
  },
  { collection: 'applicationHistory' }
);

export const ApplicationHistoryModel = mongoose.model<IApplicationHistory>(
  'ApplicationHistory',
  ApplicationHistorySchema
);
