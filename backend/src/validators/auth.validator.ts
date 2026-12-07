import { z } from 'zod';

const cnicSchema = z
  .string()
  .regex(/^\d{5}-\d{7}-\d$/, 'Enter a valid 13-digit CNIC (XXXXX-XXXXXXX-X).');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().min(10).max(20),
  cnic: cnicSchema.optional(),
  password: z.string().min(8).max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10).optional()
});
