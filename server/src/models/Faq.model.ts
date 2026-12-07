import mongoose, { Document, Schema } from 'mongoose';

export interface IFaq extends Document {
  _id: mongoose.Types.ObjectId;
  category: string;
  questionEn: string;
  answerEn: string;
  questionUr: string;
  answerUr: string;
  sourceReference: string;
  version: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FaqSchema = new Schema<IFaq>(
  {
    category: { type: String, required: true, trim: true, index: true },
    questionEn: { type: String, required: true, trim: true },
    answerEn: { type: String, required: true, trim: true },
    questionUr: { type: String, default: '', trim: true },
    answerUr: { type: String, default: '', trim: true },
    sourceReference: { type: String, required: true, trim: true },
    version: { type: String, default: '2026.1' },
    isPublished: { type: Boolean, default: true, index: true }
  },
  { timestamps: true }
);

export const FaqModel = mongoose.model<IFaq>('Faq', FaqSchema);
