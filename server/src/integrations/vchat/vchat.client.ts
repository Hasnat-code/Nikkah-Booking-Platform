import { getIntegrationsConfig } from '../../config/integrations';

export interface VchatTemplateInput {
  to: string;
  templateName: string;
  languageCode?: string;
  parameters?: string[];
}

export interface VchatSessionInput {
  to: string;
  message: string;
}

export interface VchatSendResult {
  ok: boolean;
  mocked: boolean;
  messageId: string;
}

export const vchatClient = {
  async sendTemplateMessage(input: VchatTemplateInput): Promise<VchatSendResult> {
    const cfg = getIntegrationsConfig();
    if (!cfg.vchat.configured || cfg.mockMode) {
      return {
        ok: true,
        mocked: true,
        messageId: `vchat-mock-tpl-${Date.now()}`
      };
    }

    const response = await fetch(`${cfg.vchat.apiBaseUrl}/api/messages/send-template`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.vchat.apiKey}`
      },
      body: JSON.stringify({
        wabaId: cfg.vchat.wabaId,
        phoneNumberId: cfg.vchat.phoneNumberId,
        to: input.to,
        templateName: input.templateName,
        languageCode: input.languageCode || 'en',
        parameters: input.parameters || []
      })
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`vChat template send failed (${response.status}): ${text}`);
    }

    const data = (await response.json()) as { messageId?: string; id?: string };
    return {
      ok: true,
      mocked: false,
      messageId: data.messageId || data.id || `vchat-tpl-${Date.now()}`
    };
  },

  async sendSessionMessage(input: VchatSessionInput): Promise<VchatSendResult> {
    const cfg = getIntegrationsConfig();
    if (!cfg.vchat.configured || cfg.mockMode) {
      return {
        ok: true,
        mocked: true,
        messageId: `vchat-mock-msg-${Date.now()}`
      };
    }

    const response = await fetch(`${cfg.vchat.apiBaseUrl}/api/messages/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.vchat.apiKey}`
      },
      body: JSON.stringify({
        wabaId: cfg.vchat.wabaId,
        phoneNumberId: cfg.vchat.phoneNumberId,
        to: input.to,
        text: input.message
      })
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`vChat message send failed (${response.status}): ${text}`);
    }

    const data = (await response.json()) as { messageId?: string; id?: string };
    return {
      ok: true,
      mocked: false,
      messageId: data.messageId || data.id || `vchat-msg-${Date.now()}`
    };
  }
};
