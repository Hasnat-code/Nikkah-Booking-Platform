import mongoose, { Document, Schema } from 'mongoose';
import { SLOT_STATUSES, SlotStatus } from '../types/enums';

export interface ISlot extends Document {
  _id: mongoose.Types.ObjectId;
  date: string;
  startTime: string;
  endTime: string;
  status: SlotStatus;
  heldUntil?: Date | null;
  applicationId?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const SlotSchema = new Schema<ISlot>(
  {
    date: { type: String, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    status: { type: String, enum: SLOT_STATUSES, default: 'Available', index: true },
    heldUntil: { type: Date, default: null },
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', default: null }
  },
  { timestamps: true }
);

// Reject concurrent double-bookings for the same date and startTime at the DB index level.
SlotSchema.index(
  { date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['Held', 'Confirmed'] } }
  }
);

export const SlotModel = mongoose.model<ISlot>('Slot', SlotSchema);
