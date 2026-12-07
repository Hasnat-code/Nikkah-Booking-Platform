export const USER_ROLES = [
  'Applicant',
  'SuperAdmin',
  'BookingAdmin',
  'FinanceAdmin',
  'DocumentAdmin',
  'SupportAdmin',
  'SecurityReception'
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const APPLICATION_STATUSES = [
  'Draft',
  'PendingApproval',
  'ChangesRequested',
  'Rejected',
  'ApprovedPaymentPending',
  'PaymentProofSubmitted',
  'PaymentUnderReview',
  'PaymentRejected',
  'ConfirmedDocumentsPending',
  'DocumentsUnderReview',
  'ReadyForNikah',
  'NikahConducted',
  'CertificatePending',
  'CertificateUploaded',
  'Completed',
  'Cancelled',
  'Expired',
  'NoShow',
  'Rescheduled'
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const SLOT_STATUSES = ['Available', 'Held', 'Confirmed', 'Blocked'] as const;
export type SlotStatus = (typeof SLOT_STATUSES)[number];

export const PAYMENT_METHODS = ['EasyPaisa', 'SadaPay', 'BankTransfer', 'Cash'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['Pending', 'Submitted', 'Verified', 'Rejected'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const DOCUMENT_PERSON_ROLES = [
  'Groom',
  'GroomFather',
  'GroomWitness1',
  'GroomWitness2',
  'Bride',
  'BrideFatherOrWali',
  'BrideWitness1',
  'BrideWitness2'
] as const;

export type DocumentPersonRole = (typeof DOCUMENT_PERSON_ROLES)[number];

export const DOCUMENT_STATUSES = ['Missing', 'Uploaded', 'Verified', 'Rejected'] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const CERTIFICATE_STATUSES = ['Pending', 'Uploaded', 'Delivered'] as const;
export type CertificateStatus = (typeof CERTIFICATE_STATUSES)[number];

export const RESIDENCY_TYPES = ['Resident', 'NonResident'] as const;
export type ResidencyType = (typeof RESIDENCY_TYPES)[number];

export const MARITAL_STATUSES = ['Unmarried', 'Divorced', 'Widowed'] as const;
export type MaritalStatus = (typeof MARITAL_STATUSES)[number];

export const NOTIFICATION_CHANNELS = ['email', 'whatsapp', 'n8n'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_STATUSES = ['Queued', 'Sent', 'Failed'] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

export const ESCALATION_STATUSES = ['Open', 'InProgress', 'Resolved'] as const;
export type EscalationStatus = (typeof ESCALATION_STATUSES)[number];

export const SLOT_RELEASING_STATUSES: ApplicationStatus[] = [
  'Rejected',
  'Cancelled',
  'Expired',
  'NoShow',
  'Rescheduled'
];
