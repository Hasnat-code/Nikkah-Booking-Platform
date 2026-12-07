import mongoose, { Document, Schema } from 'mongoose';
import { USER_ROLES, UserRole } from '../types/enums';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  cnicEncrypted?: string;
  cnicMasked?: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  mfaEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    cnicEncrypted: { type: String, select: false },
    cnicMasked: { type: String },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'Applicant', index: true },
    isActive: { type: Boolean, default: true },
    mfaEnabled: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<IUser>('User', UserSchema);
