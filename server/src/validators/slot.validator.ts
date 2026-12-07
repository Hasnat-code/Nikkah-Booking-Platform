import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}$/;

export const availabilityQuerySchema = z.object({
  date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD.')
});

export const blockSlotSchema = z.object({
  date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD.'),
  startTime: z.string().regex(timeRegex, 'Start time must be HH:mm.').optional(),
  endTime: z.string().regex(timeRegex, 'End time must be HH:mm.').optional(),
  fullDay: z.boolean().default(false),
  reason: z.string().trim().min(3).max(200)
});
