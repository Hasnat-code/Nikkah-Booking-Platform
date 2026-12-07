import { NextFunction, Request, Response } from 'express';
import { getIntegrationsConfig } from '../../config/integrations';
import { NotificationModel } from '../../models/Notification.model';
import { AppError } from '../../utils/AppError';
import { verifyHmacSignature } from '../chatwoot/chatwoot.webhook';

export function verifyVchatWebhook(req: Request, res: Response, next: NextFunction): void {
  try {
    const cfg = getIntegrationsConfig();
    const mode = req.query['hub.mode'] as string | undefined;
    const token = req.query['hub.verify_token'] as string | undefined;
    const challenge = req.query['hub.challenge'] as string | undefined;

    if (
      mode === 'subscribe' &&
      cfg.vchat.webhookVerifyToken &&
      token === cfg.vchat.webhookVerifyToken
    ) {
      res.status(200).send(challenge || 'OK');
      return;
    }

    throw new AppError(403, 'vChat webhook verification failed.', 'INVALID_VERIFY_TOKEN');
  } catch (err) {
    next(err);
  }
}

export async function handleVchatWebhook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cfg = getIntegrationsConfig();
    const signature =
      (req.headers['x-vchat-signature'] as string | undefined) ||
      (req.headers['x-hub-signature-256'] as string | undefined);

    if (
      !cfg.vchat.webhookSecret ||
      !verifyHmacSignature(req.rawBody, signature, cfg.vchat.webhookSecret)
    ) {
      throw new AppError(401, 'Invalid vChat webhook signature.', 'INVALID_WEBHOOK_SIGNATURE');
    }

    const body = req.body as {
      messageId?: string;
      status?: 'sent' | 'delivered' | 'read' | 'failed';
      error?: string;
    };

    if (body.messageId && body.status) {
      const mappedStatus = body.status === 'failed' ? 'Failed' : 'Sent';
      await NotificationModel.findOneAndUpdate(
        { providerMessageId: body.messageId },
        {
          status: mappedStatus,
          lastError: body.error || '',
          $set: { 'payload.deliveryState': body.status }
        }
      );
    }

    res.status(200).json({ success: true, processed: true });
  } catch (err) {
    next(err);
  }
}
