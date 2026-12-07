import { z } from 'zod';
import { PAYMENT_METHODS } from '../types/enums';

export const submitPaymentProofSchema = z.object({
  method: z.enum(PAYMENT_METHODS),
  transactionRef: z.string().trim().min(3).max(120)
});

export const rejectPaymentSchema = z.object({
  reason: z.string().trim().min(3).max(300)
});

export const cashPaymentSchema = z.object({
  receiptNote: z.string().trim().max(200).optional()
});
