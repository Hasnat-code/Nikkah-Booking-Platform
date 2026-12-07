import { z } from 'zod';

export const createFaqSchema = z.object({
  category: z.string().trim().min(2).max(80),
  questionEn: z.string().trim().min(5).max(300),
  answerEn: z.string().trim().min(5).max(1500),
  questionUr: z.string().trim().max(300).optional().default(''),
  answerUr: z.string().trim().max(1500).optional().default(''),
  sourceReference: z.string().trim().min(2).max(200),
  version: z.string().trim().default('2026.1'),
  isPublished: z.boolean().default(true)
});

export const chatbotAskSchema = z.object({
  question: z.string().trim().min(2).max(1000),
  applicationCode: z.string().trim().max(40).optional(),
  userName: z.string().trim().max(100).optional(),
  userContact: z.string().trim().max(100).optional()
});

export const chatbotEscalateSchema = z.object({
  question: z.string().trim().min(2).max(1000),
  conversationSummary: z.string().trim().max(1500).optional().default(''),
  applicationCode: z.string().trim().max(40).optional(),
  userName: z.string().trim().max(100).optional().default('Mosque Visitor'),
  userContact: z.string().trim().max(100).optional().default('')
});
