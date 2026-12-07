import mongoose, { Document, Schema } from 'mongoose';

export interface IBlockedSlot extends Document {
  _id: mongoose.Types.ObjectId;
  date: string;
  startTime?: string;
  endTime?: string;
  fullDay: boolean;
  reason: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const BlockedSlotSchema = new Schema<IBlockedSlot>(
  {
    date: { type: String, required: true, index: true },
    startTime: { type: String },
    endTime: { type: String },
    fullDay: { type: Boolean, default: false },
    reason: { type: String, required: true, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

BlockedSlotSchema.index({ date: 1, startTime: 1 });

export const BlockedSlotModel = mongoose.model<IBlockedSlot>('BlockedSlot', BlockedSlotSchema);
