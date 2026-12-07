import mongoose, { Document, Schema } from 'mongoose';

export interface IAdminSettings extends Document {
  _id: mongoose.Types.ObjectId;
  bookingFeePkr: number;
  slotDurationMinutes: number;
  minAdvanceDays: number;
  holdDurationHours: number;
  paymentDeadlineHours: number;
  maxGuests: number;
  operatingHoursStart: string;
  operatingHoursEnd: string;
  mosqueRulesVersion: string;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSettingsSchema = new Schema<IAdminSettings>(
  {
    bookingFeePkr: { type: Number, required: true, default: 1000 },
    slotDurationMinutes: { type: Number, required: true, default: 30 },
    minAdvanceDays: { type: Number, required: true, default: 15 },
    holdDurationHours: { type: Number, required: true, default: 24 },
    paymentDeadlineHours: { type: Number, required: true, default: 48 },
    maxGuests: { type: Number, required: true, default: 100 },
    operatingHoursStart: { type: String, required: true, default: '09:00' },
    operatingHoursEnd: { type: String, required: true, default: '17:00' },
    mosqueRulesVersion: { type: String, required: true, default: '2026.1' }
  },
  { timestamps: true, collection: 'adminSettings' }
);

export const AdminSettingsModel = mongoose.model<IAdminSettings>(
  'AdminSettings',
  AdminSettingsSchema
);
