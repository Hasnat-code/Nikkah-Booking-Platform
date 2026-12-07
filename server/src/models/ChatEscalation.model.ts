import mongoose, { Document, Schema } from 'mongoose';
import { ESCALATION_STATUSES, EscalationStatus } from '../types/enums';

export interface IChatEscalation extends Document {
  _id: mongoose.Types.ObjectId;
  applicationCode?: string;
  userName?: string;
  userContact?: string;
  userQuestion: string;
  conversationSummary: string;
  chatwootConversationId?: string;
  vchatTicketId?: string;
  status: EscalationStatus;
  assignedTo?: mongoose.Types.ObjectId | null;
  resolutionNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ChatEscalationSchema = new Schema<IChatEscalation>(
  {
    applicationCode: { type: String, default: '', index: true },
    userName: { type: String, default: 'Mosque Visitor' },
    userContact: { type: String, default: '' },
    userQuestion: { type: String, required: true },
    conversationSummary: { type: String, default: '' },
    chatwootConversationId: { type: String, default: '', index: true },
    vchatTicketId: { type: String, default: '' },
    status: { type: String, enum: ESCALATION_STATUSES, default: 'Open', index: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    resolutionNotes: { type: String, default: '' }
  },
  { timestamps: true, collection: 'chatEscalations' }
);

export const ChatEscalationModel = mongoose.model<IChatEscalation>(
  'ChatEscalation',
  ChatEscalationSchema
);
