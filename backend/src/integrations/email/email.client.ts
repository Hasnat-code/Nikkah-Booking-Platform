import nodemailer from 'nodemailer';
import { getIntegrationsConfig } from '../../config/integrations';

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailSendResult {
  ok: boolean;
  mocked: boolean;
  messageId: string;
}

export async function sendTransactionalEmail(payload: EmailPayload): Promise<EmailSendResult> {
  const cfg = getIntegrationsConfig();
  if (!cfg.email.configured || cfg.mockMode) {
    return {
      ok: true,
      mocked: true,
      messageId: `mock-email-${Date.now()}`
    };
  }

  const transporter = nodemailer.createTransport({
    host: cfg.email.smtpHost,
    port: cfg.email.smtpPort,
    secure: cfg.email.smtpPort === 465,
    auth: {
      user: cfg.email.smtpUser,
      pass: cfg.email.smtpPass
    }
  });

  const info = await transporter.sendMail({
    from: cfg.email.from,
    to: payload.to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html
  });

  return {
    ok: true,
    mocked: false,
    messageId: info.messageId || `email-${Date.now()}`
  };
}
