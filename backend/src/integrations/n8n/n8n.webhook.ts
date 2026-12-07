import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { getIntegrationsConfig } from '../../config/integrations';
import { ApplicationModel } from '../../models/Application.model';
import { NotificationModel } from '../../models/Notification.model';
import { AppError } from '../../utils/AppError';
import { vchatClient } from '../vchat/vchat.client';
import { sendTransactionalEmail } from '../email/email.client';

function safeSecretCompare(provided: string | undefined, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided.trim(), 'utf8');
  const b = Buffer.from(expected.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function handleN8nCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cfg = getIntegrationsConfig();
    const providedSecret = req.headers['x-n8n-callback-secret'] as string | undefined;

    if (!cfg.n8n.callbackSecret || !safeSecretCompare(providedSecret, cfg.n8n.callbackSecret)) {
      throw new AppError(403, 'Invalid n8n callback secret.', 'INVALID_N8N_SECRET');
    }

    const body = req.body as {
      action?: string;
      reminderWindow?: '7d' | '3d' | '1d';
      applicationCode?: string;
      notificationId?: string;
      deliveryStatus?: 'Sent' | 'Failed';
      errorMessage?: string;
    };

    if (body.notificationId && body.deliveryStatus) {
      await NotificationModel.findByIdAndUpdate(body.notificationId, {
        status: body.deliveryStatus,
        lastError: body.errorMessage || ''
      });
      res.status(200).json({ success: true, updated: true });
      return;
    }

    if (body.action === 'trigger_reminder' || body.reminderWindow) {
      const windowTag = body.reminderWindow || '7d';
      const query = body.applicationCode
        ? { applicationCode: body.applicationCode }
        : { status: { $in: ['ConfirmedDocumentsPending', 'DocumentsUnderReview', 'ReadyForNikah'] } };

      const apps = await ApplicationModel.find(query).limit(50);
      let dispatched = 0;

      for (const app of apps) {
        const messageText = `Reminder (${windowTag}): Nikah ceremony ${app.applicationCode} is scheduled on ${app.slotDate} at ${app.slotStartTime}. Bring original CNICs.`;
        const waRes = await vchatClient.sendTemplateMessage({
          to: app.mobileNumber,
          templateName: `nikah_reminder_${windowTag}`,
          parameters: [app.applicationCode, app.slotDate, app.slotStartTime]
        });
        await sendTransactionalEmail({
          to: app.email,
          subject: `Nikah Reminder (${windowTag}): ${app.applicationCode}`,
          text: messageText
        });
        await NotificationModel.create({
          applicationId: app._id,
          channel: 'n8n',
          recipient: app.mobileNumber,
          templateKey: `nikah_reminder_${windowTag}`,
          payload: { applicationCode: app.applicationCode, reminderWindow: windowTag },
          status: 'Sent',
          providerMessageId: waRes.messageId
        });
        dispatched += 1;
      }

      res.status(200).json({ success: true, dispatched, reminderWindow: windowTag });
      return;
    }

    res.status(200).json({ success: true, acknowledged: true });
  } catch (err) {
    next(err);
  }
}
