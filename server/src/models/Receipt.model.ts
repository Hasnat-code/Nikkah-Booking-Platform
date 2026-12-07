import mongoose, { Document, Schema } from 'mongoose';

export interface IReceipt extends Document {
  _id: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  receiptNumber: string;
  pdfFileKey: string;
  qrToken: string;
  issuedAt: Date;
  issuedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ReceiptSchema = new Schema<IReceipt>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true, unique: true },
    receiptNumber: { type: String, required: true, unique: true, index: true },
    pdfFileKey: { type: String, required: true },
    qrToken: { type: String, required: true, unique: true, index: true },
    issuedAt: { type: Date, default: Date.now },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

export const ReceiptModel = mongoose.model<IReceipt>('Receipt', ReceiptSchema);
