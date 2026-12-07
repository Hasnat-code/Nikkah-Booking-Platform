import mongoose, { Document, Schema } from 'mongoose';
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES,
  NotificationChannel,
  NotificationStatus
} from '../types/enums';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  applicationId?: mongoose.Types.ObjectId | null;
  channel: NotificationChannel;
  recipient: string;
  templateKey: string;
  payload: Record<string, unknown>;
  status: NotificationStatus;
  retryCount: number;
  lastError?: string;
  providerMessageId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', default: null, index: true },
    channel: { type: String, enum: NOTIFICATION_CHANNELS, required: true, index: true },
    recipient: { type: String, required: true },
    templateKey: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
    status: { type: String, enum: NOTIFICATION_STATUSES, default: 'Queued', index: true },
    retryCount: { type: Number, default: 0 },
    lastError: { type: String, default: '' },
    providerMessageId: { type: String, default: '', index: true }
  },
  { timestamps: true }
);

export const NotificationModel = mongoose.model<INotification>('Notification', NotificationSchema);
