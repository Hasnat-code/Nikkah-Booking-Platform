import { getIntegrationsConfig } from '../../config/integrations';

export interface ChatwootContactInput {
  name: string;
  email?: string;
  phone?: string;
}

export interface ChatwootEscalationInput {
  contact: ChatwootContactInput;
  applicationCode?: string;
  userQuestion: string;
  conversationSummary: string;
}

export interface ChatwootClientResult {
  ok: boolean;
  mocked: boolean;
  contactId?: string;
  conversationId: string;
}

export const chatwootClient = {
  async upsertContact(input: ChatwootContactInput): Promise<{ ok: boolean; mocked: boolean; contactId: string }> {
    const cfg = getIntegrationsConfig();
    if (!cfg.chatwoot.configured || cfg.mockMode) {
      return {
        ok: true,
        mocked: true,
        contactId: `cw-mock-contact-${Date.now()}`
      };
    }

    const url = `${cfg.chatwoot.baseUrl}/api/v1/accounts/${cfg.chatwoot.accountId}/contacts`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        api_access_token: cfg.chatwoot.apiAccessToken
      },
      body: JSON.stringify({
        inbox_id: Number(cfg.chatwoot.inboxId),
        name: input.name,
        email: input.email || undefined,
        phone_number: input.phone || undefined
      })
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Chatwoot contact creation failed (${response.status}): ${text}`);
    }

    const data = (await response.json()) as { payload?: { contact?: { id?: number | string } }; id?: number | string };
    const contactId = String(data.payload?.contact?.id ?? data.id ?? `cw-${Date.now()}`);
    return { ok: true, mocked: false, contactId };
  },

  async createEscalationConversation(input: ChatwootEscalationInput): Promise<ChatwootClientResult> {
    const cfg = getIntegrationsConfig();
    if (!cfg.chatwoot.configured || cfg.mockMode) {
      return {
        ok: true,
        mocked: true,
        contactId: `cw-mock-contact-${Date.now()}`,
        conversationId: `cw-mock-conv-${Date.now()}`
      };
    }

    const contactRes = await this.upsertContact(input.contact);
    const convUrl = `${cfg.chatwoot.baseUrl}/api/v1/accounts/${cfg.chatwoot.accountId}/conversations`;
    const convRes = await fetch(convUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        api_access_token: cfg.chatwoot.apiAccessToken
      },
      body: JSON.stringify({
        inbox_id: Number(cfg.chatwoot.inboxId),
        contact_id: Number(contactRes.contactId),
        custom_attributes: {
          application_code: input.applicationCode || 'UNSPECIFIED'
        }
      })
    });

    if (!convRes.ok) {
      const text = await convRes.text();
      throw new Error(`Chatwoot conversation creation failed (${convRes.status}): ${text}`);
    }

    const convData = (await convRes.json()) as { id?: number | string };
    const conversationId = String(convData.id ?? `cw-conv-${Date.now()}`);

    await this.sendConversationMessage(
      conversationId,
      `Question: ${input.userQuestion}\nSummary: ${input.conversationSummary}`
    );

    return {
      ok: true,
      mocked: false,
      contactId: contactRes.contactId,
      conversationId
    };
  },

  async sendConversationMessage(
    conversationId: string,
    content: string
  ): Promise<{ ok: boolean; mocked: boolean }> {
    const cfg = getIntegrationsConfig();
    if (!cfg.chatwoot.configured || cfg.mockMode) {
      return { ok: true, mocked: true };
    }

    const msgUrl = `${cfg.chatwoot.baseUrl}/api/v1/accounts/${cfg.chatwoot.accountId}/conversations/${conversationId}/messages`;
    const response = await fetch(msgUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        api_access_token: cfg.chatwoot.apiAccessToken
      },
      body: JSON.stringify({
        content,
        message_type: 'incoming'
      })
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Chatwoot message failed (${response.status}): ${text}`);
    }

    return { ok: true, mocked: false };
  }
};
