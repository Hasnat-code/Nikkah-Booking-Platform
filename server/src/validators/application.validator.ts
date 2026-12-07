import { z } from 'zod';
import { MARITAL_STATUSES, RESIDENCY_TYPES } from '../types/enums';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}$/;
const cnicRegex = /^\d{5}-\d{7}-\d$/;

export const createApplicationSchema = z.object({
  applicantName: z.string().trim().min(2).max(120),
  cnic: z.string().trim().regex(cnicRegex, 'Enter a valid 13-digit CNIC (XXXXX-XXXXXXX-X).'),
  address: z.string().trim().min(5).max(300),
  residencyType: z.enum(RESIDENCY_TYPES),
  guestCount: z.coerce.number().int().min(1).max(100),
  slotDate: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD.'),
  slotStartTime: z.string().regex(timeRegex, 'Start time must be HH:mm.'),
  mobileNumber: z.string().trim().min(10).max(20),
  email: z.string().trim().email(),
  brideName: z.string().trim().min(2).max(120),
  groomName: z.string().trim().min(2).max(120),
  brideMaritalStatus: z.enum(MARITAL_STATUSES),
  groomMaritalStatus: z.enum(MARITAL_STATUSES),
  recommendedBy: z.string().trim().max(120).optional().default(''),
  digitalSignature: z.string().trim().min(2).max(120),
  digitalConsentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Accept the official mosque rules to continue.' })
  }),
  exceptionOverride: z.boolean().optional().default(false),
  exceptionReason: z.string().trim().max(300).optional()
});

export const updateApplicationSchema = z.object({
  address: z.string().trim().min(5).max(300).optional(),
  guestCount: z.coerce.number().int().min(1).max(100).optional(),
  mobileNumber: z.string().trim().min(10).max(20).optional(),
  recommendedBy: z.string().trim().max(120).optional(),
  internalNotes: z.string().trim().max(1000).optional()
});

export const reviewApplicationSchema = z.object({
  decision: z.enum(['approve', 'reject', 'request_changes']),
  reason: z.string().trim().max(400).optional()
});

export const rescheduleApplicationSchema = z.object({
  slotDate: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD.'),
  slotStartTime: z.string().regex(timeRegex, 'Start time must be HH:mm.'),
  reason: z.string().trim().max(300).optional(),
  exceptionOverride: z.boolean().optional().default(false)
});

export const ceremonyStatusSchema = z.object({
  action: z.enum(['arrived', 'conducted', 'no_show', 'cancel']),
  reason: z.string().trim().max(300).optional()
});
