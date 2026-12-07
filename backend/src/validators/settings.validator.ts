import { z } from 'zod';

export const updateSettingsSchema = z.object({
  bookingFeePkr: z.coerce.number().int().min(0).optional(),
  slotDurationMinutes: z.coerce.number().int().min(15).max(120).optional(),
  minAdvanceDays: z.coerce.number().int().min(0).max(90).optional(),
  holdDurationHours: z.coerce.number().int().min(1).max(168).optional(),
  paymentDeadlineHours: z.coerce.number().int().min(1).max(168).optional(),
  maxGuests: z.coerce.number().int().min(1).max(500).optional(),
  operatingHoursStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  operatingHoursEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  mosqueRulesVersion: z.string().trim().min(1).max(30).optional()
});
