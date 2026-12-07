import mongoose from 'mongoose';
import { NotificationModel } from '../models/Notification.model';
import { sendTransactionalEmail } from '../integrations/email/email.client';
import { vchatClient } from '../integrations/vchat/vchat.client';
import { n8nClient, N8nEventName } from '../integrations/n8n/n8n.client';
import { AppError } from '../utils/AppError';

export interface DispatchNotificationInput {
  applicationId?: mongoose.Types.ObjectId | string | null;
  applicationCode?: string;
  email?: string;
  phone?: string;
  templateKey: string;
  subject: string;
  message: string;
  n8nEvent?: N8nEventName;
  payload?: Record<string, unknown>;
}

export const notificationService = {
  async dispatchAll(input: DispatchNotificationInput): Promise<void> {
    const appObjId = input.applicationId
      ? new mongoose.Types.ObjectId(String(input.applicationId))
      : null;

    if (input.email) {
      try {
        const res = await sendTransactionalEmail({
          to: input.email,
          subject: input.subject,
          text: input.message
        });
        await NotificationModel.create({
          applicationId: appObjId,
          channel: 'email',
          recipient: input.email,
          templateKey: input.templateKey,
          payload: { subject: input.subject, ...input.payload },
          status: 'Sent',
          providerMessageId: res.messageId
        });
      } catch (err) {
        await NotificationModel.create({
          applicationId: appObjId,
          channel: 'email',
          recipient: input.email,
          templateKey: input.templateKey,
          payload: { subject: input.subject, ...input.payload },
          status: 'Failed',
          lastError: err instanceof Error ? err.message : 'Email dispatch failed'
        });
      }
    }

    if (input.phone) {
      try {
        const res = await vchatClient.sendSessionMessage({
          to: input.phone,
          message: input.message
        });
        await NotificationModel.create({
          applicationId: appObjId,
          channel: 'whatsapp',
          recipient: input.phone,
          templateKey: input.templateKey,
          payload: { message: input.message, ...input.payload },
          status: 'Sent',
          providerMessageId: res.messageId
        });
      } catch (err) {
        await NotificationModel.create({
          applicationId: appObjId,
          channel: 'whatsapp',
          recipient: input.phone,
          templateKey: input.templateKey,
          payload: { message: input.message, ...input.payload },
          status: 'Failed',
          lastError: err instanceof Error ? err.message : 'WhatsApp dispatch failed'
        });
      }
    }

    if (input.n8nEvent) {
      try {
        const res = await n8nClient.triggerEvent(input.n8nEvent, {
          applicationCode: input.applicationCode,
          templateKey: input.templateKey,
          ...input.payload
        });
        await NotificationModel.create({
          applicationId: appObjId,
          channel: 'n8n',
          recipient: input.n8nEvent,
          templateKey: input.templateKey,
          payload: input.payload || {},
          status: 'Sent',
          providerMessageId: res.deliveryId
        });
      } catch (err) {
        await NotificationModel.create({
          applicationId: appObjId,
          channel: 'n8n',
          recipient: input.n8nEvent,
          templateKey: input.templateKey,
          payload: input.payload || {},
          status: 'Failed',
          lastError: err instanceof Error ? err.message : 'n8n trigger failed'
        });
      }
    }
  },

  async list(limit = 100) {
    return NotificationModel.find().sort({ createdAt: -1 }).limit(limit);
  },

  async retry(notificationId: string) {
    const notif = await NotificationModel.findById(notificationId);
    if (!notif) {
      throw new AppError(404, 'Notification record not found.', 'NOT_FOUND');
    }
    notif.retryCount += 1;

    try {
      if (notif.channel === 'email') {
        const res = await sendTransactionalEmail({
          to: notif.recipient,
          subject: String(notif.payload.subject || 'Grand Jame Masjid Update'),
          text: String(notif.payload.message || notif.templateKey)
        });
        notif.providerMessageId = res.messageId;
      } else if (notif.channel === 'whatsapp') {
        const res = await vchatClient.sendSessionMessage({
          to: notif.recipient,
          message: String(notif.payload.message || notif.templateKey)
        });
        notif.providerMessageId = res.messageId;
      } else if (notif.channel === 'n8n') {
        const res = await n8nClient.triggerEvent(
          (notif.recipient as N8nEventName) || 'application.submitted',
          notif.payload
        );
        notif.providerMessageId = res.deliveryId;
      }
      notif.status = 'Sent';
      notif.lastError = '';
    } catch (err) {
      notif.status = 'Failed';
      notif.lastError = err instanceof Error ? err.message : 'Retry failed';
    }

    await notif.save();
    return notif;
  }
};
