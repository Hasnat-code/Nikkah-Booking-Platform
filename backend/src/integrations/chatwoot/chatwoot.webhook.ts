import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { getIntegrationsConfig } from '../../config/integrations';
import { ChatEscalationModel } from '../../models/ChatEscalation.model';
import { AppError } from '../../utils/AppError';

export function verifyHmacSignature(
  rawBody: Buffer | undefined,
  signatureHeader: string | undefined,
  secret: string
): boolean {
  if (!secret || !signatureHeader || !rawBody) return false;
  const cleanSig = signatureHeader.replace(/^sha256=/i, '').trim();
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  const sigBuf = Buffer.from(cleanSig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function handleChatwootWebhook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cfg = getIntegrationsConfig();
    const secret = cfg.chatwoot.webhookSecret;
    const signature =
      (req.headers['x-chatwoot-signature'] as string | undefined) ||
      (req.headers['x-hub-signature-256'] as string | undefined);

    if (!secret || !verifyHmacSignature(req.rawBody, signature, secret)) {
      throw new AppError(401, 'Invalid Chatwoot webhook signature.', 'INVALID_WEBHOOK_SIGNATURE');
    }

    const payload = req.body as {
      event?: string;
      id?: string | number;
      status?: string;
      content?: string;
      conversation?: { id?: string | number; status?: string };
    };

    const convId = String(payload.conversation?.id ?? payload.id ?? '');
    if (convId) {
      const escalation = await ChatEscalationModel.findOne({ chatwootConversationId: convId });
      if (escalation) {
        const nextStatus = payload.conversation?.status || payload.status;
        if (nextStatus === 'resolved') {
          escalation.status = 'Resolved';
        } else if (payload.event === 'message_created') {
          escalation.status = 'InProgress';
        }
        if (payload.content) {
          escalation.resolutionNotes = escalation.resolutionNotes
            ? `${escalation.resolutionNotes}\n${payload.content}`
            : payload.content;
        }
        await escalation.save();
      }
    }

    res.status(200).json({ success: true, received: true });
  } catch (err) {
    next(err);
  }
}
