import { z } from 'zod';
import { DOCUMENT_PERSON_ROLES } from '../types/enums';

export const documentUploadParamsSchema = z.object({
  applicationId: z.string().min(1),
  personRole: z.enum(DOCUMENT_PERSON_ROLES)
});

export const reviewDocumentSchema = z.object({
  decision: z.enum(['Verified', 'Rejected']),
  reason: z.string().trim().max(300).optional()
});
