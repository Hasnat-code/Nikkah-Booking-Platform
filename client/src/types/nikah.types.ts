export type UserRole =
  | 'Applicant'
  | 'SuperAdmin'
  | 'BookingAdmin'
  | 'FinanceAdmin'
  | 'DocumentAdmin'
  | 'SupportAdmin'
  | 'SecurityReception';

export type ApplicationStatus =
  | 'Draft'
  | 'PendingApproval'
  | 'ChangesRequested'
  | 'Rejected'
  | 'ApprovedPaymentPending'
  | 'PaymentProofSubmitted'
  | 'PaymentUnderReview'
  | 'PaymentRejected'
  | 'ConfirmedDocumentsPending'
  | 'DocumentsUnderReview'
  | 'ReadyForNikah'
  | 'NikahConducted'
  | 'CertificatePending'
  | 'CertificateUploaded'
  | 'Completed'
  | 'Cancelled'
  | 'Expired'
  | 'NoShow'
  | 'Rescheduled';

export type DocumentPersonRole =
  | 'Groom'
  | 'GroomFather'
  | 'GroomWitness1'
  | 'GroomWitness2'
  | 'Bride'
  | 'BrideFatherOrWali'
  | 'BrideWitness1'
  | 'BrideWitness2';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  cnicMasked?: string;
  role: UserRole;
  isActive: boolean;
}

export interface SlotAvailabilityItem {
  startTime: string;
  endTime: string;
  status: 'Available' | 'Held' | 'Confirmed' | 'Blocked';
  reason?: string;
}

export interface ApplicationRecord {
  _id: string;
  applicationCode: string;
  applicantName: string;
  cnic: string;
  address: string;
  residencyType: 'Resident' | 'NonResident';
  guestCount: number;
  slotDate: string;
  slotStartTime: string;
  slotEndTime: string;
  mobileNumber: string;
  email: string;
  brideName: string;
  groomName: string;
  brideMaritalStatus: 'Unmarried' | 'Divorced' | 'Widowed';
  groomMaritalStatus: 'Unmarried' | 'Divorced' | 'Widowed';
  recommendedBy?: string;
  status: ApplicationStatus;
  arrivedAt?: string | null;
  conductedAt?: string | null;
  createdAt?: string;
}

export interface PaymentRecord {
  _id: string;
  applicationId: string | ApplicationRecord;
  amount: number;
  method?: 'EasyPaisa' | 'SadaPay' | 'BankTransfer' | 'Cash';
  transactionRef?: string;
  proofFileKey?: string;
  status: 'Pending' | 'Submitted' | 'Verified' | 'Rejected';
  rejectionReason?: string;
}

export interface DocumentChecklistItem {
  _id: string;
  applicationId: string;
  personRole: DocumentPersonRole;
  status: 'Missing' | 'Uploaded' | 'Verified' | 'Rejected';
  rejectionReason?: string;
  updatedAt?: string;
}

export interface HistoryEntry {
  _id: string;
  fromStatus: string;
  toStatus: string;
  actorRole: string;
  reason?: string;
  timestamp: string;
}

export interface FaqEntry {
  _id?: string;
  category: string;
  questionEn: string;
  answerEn: string;
  questionUr: string;
  answerUr: string;
  sourceReference: string;
}

export interface EscalationEntry {
  _id: string;
  applicationCode?: string;
  userName?: string;
  userContact?: string;
  userQuestion: string;
  conversationSummary: string;
  chatwootConversationId?: string;
  status: 'Open' | 'InProgress' | 'Resolved';
  createdAt: string;
}

export interface IntegrationsStatusPayload {
  mockMode: boolean;
  providers: {
    chatwoot: { enabled: boolean; configured: boolean; baseUrl: string };
    n8n: { enabled: boolean; configured: boolean; baseUrl: string };
    vchat: { enabled: boolean; configured: boolean; apiBaseUrl: string };
    llm: { enabled: boolean; configured: boolean; model: string };
    email: { enabled: boolean; configured: boolean; from: string };
    storage: { driver: string };
  };
}
