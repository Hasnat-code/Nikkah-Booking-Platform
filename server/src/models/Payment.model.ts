import mongoose, { Document, Schema } from 'mongoose';
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PaymentMethod,
  PaymentStatus
} from '../types/enums';

export interface IPayment extends Document {
  _id: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  amount: number;
  method?: PaymentMethod;
  transactionRef?: string;
  proofFileKey?: string;
  status: PaymentStatus;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedAt?: Date | null;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
    amount: { type: Number, required: true, default: 1000 },
    method: { type: String, enum: PAYMENT_METHODS },
    transactionRef: { type: String, trim: true },
    proofFileKey: { type: String },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'Pending', index: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' }
  },
  { timestamps: true }
);

export const PaymentModel = mongoose.model<IPayment>('Payment', PaymentSchema);
