import { env } from './env';

export interface IntegrationsConfig {
  mockMode: boolean;
  chatwoot: {
    enabled: boolean;
    baseUrl: string;
    apiAccessToken: string;
    accountId: string;
    inboxId: string;
    webhookSecret: string;
    configured: boolean;
  };
  n8n: {
    enabled: boolean;
    baseUrl: string;
    apiKey: string;
    webhookBookingEvent: string;
    webhookReminderCron: string;
    webhookEscalation: string;
    callbackSecret: string;
    configured: boolean;
  };
  vchat: {
    enabled: boolean;
    apiBaseUrl: string;
    apiKey: string;
    wabaId: string;
    phoneNumberId: string;
    webhookVerifyToken: string;
    webhookSecret: string;
    configured: boolean;
  };
  llm: {
    enabled: boolean;
    baseUrl: string;
    apiKey: string;
    model: string;
    configured: boolean;
  };
  email: {
    enabled: boolean;
    smtpHost: string;
    smtpPort: number;
    smtpUser: string;
    smtpPass: string;
    from: string;
    configured: boolean;
  };
  storage: {
    driver: 'local' | 's3';
    s3Endpoint: string;
    s3Bucket: string;
    s3AccessKeyId: string;
    s3SecretAccessKey: string;
    s3Region: string;
  };
}

function readStr(key: string, fallback: string): string {
  const val = process.env[key];
  return val !== undefined ? val : fallback;
}

function readBool(key: string, fallback: boolean): boolean {
  const val = process.env[key];
  if (val === undefined || val === '') return fallback;
  return val === 'true' || val === '1';
}

export function getIntegrationsConfig(): IntegrationsConfig {
  const chatwootEnabled = readBool('CHATWOOT_ENABLED', env.CHATWOOT_ENABLED);
  const chatwootToken = readStr('CHATWOOT_API_ACCESS_TOKEN', env.CHATWOOT_API_ACCESS_TOKEN);
  const chatwootAccount = readStr('CHATWOOT_ACCOUNT_ID', env.CHATWOOT_ACCOUNT_ID);
  const chatwootInbox = readStr('CHATWOOT_INBOX_ID', env.CHATWOOT_INBOX_ID);

  const n8nEnabled = readBool('N8N_ENABLED', env.N8N_ENABLED);
  const n8nBaseUrl = readStr('N8N_BASE_URL', env.N8N_BASE_URL);
  const n8nApiKey = readStr('N8N_API_KEY', env.N8N_API_KEY);
  const n8nBookingWebhook = readStr('N8N_WEBHOOK_BOOKING_EVENT', env.N8N_WEBHOOK_BOOKING_EVENT);

  const vchatEnabled = readBool('VCHAT_ENABLED', env.VCHAT_ENABLED);
  const vchatBaseUrl = readStr('VCHAT_API_BASE_URL', env.VCHAT_API_BASE_URL);
  const vchatApiKey = readStr('VCHAT_API_KEY', env.VCHAT_API_KEY);

  const llmEnabled = readBool('LLM_ENABLED', env.LLM_ENABLED);
  const llmApiKey = readStr('LLM_API_KEY', env.LLM_API_KEY);

  const emailEnabled = readBool('EMAIL_ENABLED', env.EMAIL_ENABLED);
  const smtpHost = readStr('SMTP_HOST', env.SMTP_HOST);
  const smtpUser = readStr('SMTP_USER', env.SMTP_USER);

  return {
    mockMode: readBool('INTEGRATION_MOCK_MODE', env.INTEGRATION_MOCK_MODE),
    chatwoot: {
      enabled: chatwootEnabled,
      baseUrl: readStr('CHATWOOT_BASE_URL', env.CHATWOOT_BASE_URL).replace(/\/+$/, ''),
      apiAccessToken: chatwootToken,
      accountId: chatwootAccount,
      inboxId: chatwootInbox,
      webhookSecret: readStr('CHATWOOT_WEBHOOK_SECRET', env.CHATWOOT_WEBHOOK_SECRET),
      configured: Boolean(chatwootEnabled && chatwootToken && chatwootAccount && chatwootInbox)
    },
    n8n: {
      enabled: n8nEnabled,
      baseUrl: n8nBaseUrl.replace(/\/+$/, ''),
      apiKey: n8nApiKey,
      webhookBookingEvent: n8nBookingWebhook,
      webhookReminderCron: readStr('N8N_WEBHOOK_REMINDER_CRON', env.N8N_WEBHOOK_REMINDER_CRON),
      webhookEscalation: readStr('N8N_WEBHOOK_ESCALATION', env.N8N_WEBHOOK_ESCALATION),
      callbackSecret: readStr('N8N_CALLBACK_SECRET', env.N8N_CALLBACK_SECRET),
      configured: Boolean(n8nEnabled && (n8nBookingWebhook || n8nBaseUrl) && n8nApiKey)
    },
    vchat: {
      enabled: vchatEnabled,
      apiBaseUrl: vchatBaseUrl.replace(/\/+$/, ''),
      apiKey: vchatApiKey,
      wabaId: readStr('VCHAT_WABA_ID', env.VCHAT_WABA_ID),
      phoneNumberId: readStr('VCHAT_PHONE_NUMBER_ID', env.VCHAT_PHONE_NUMBER_ID),
      webhookVerifyToken: readStr('VCHAT_WEBHOOK_VERIFY_TOKEN', env.VCHAT_WEBHOOK_VERIFY_TOKEN),
      webhookSecret: readStr('VCHAT_WEBHOOK_SECRET', env.VCHAT_WEBHOOK_SECRET),
      configured: Boolean(vchatEnabled && vchatBaseUrl && vchatApiKey)
    },
    llm: {
      enabled: llmEnabled,
      baseUrl: readStr('LLM_BASE_URL', env.LLM_BASE_URL).replace(/\/+$/, ''),
      apiKey: llmApiKey,
      model: readStr('LLM_MODEL', env.LLM_MODEL),
      configured: Boolean(llmEnabled && llmApiKey)
    },
    email: {
      enabled: emailEnabled,
      smtpHost,
      smtpPort: Number(readStr('SMTP_PORT', String(env.SMTP_PORT))),
      smtpUser,
      smtpPass: readStr('SMTP_PASS', env.SMTP_PASS),
      from: readStr('EMAIL_FROM', env.EMAIL_FROM),
      configured: Boolean(emailEnabled && smtpHost && smtpUser)
    },
    storage: {
      driver: (readStr('STORAGE_DRIVER', env.STORAGE_DRIVER) as 'local' | 's3') || 'local',
      s3Endpoint: readStr('S3_ENDPOINT', env.S3_ENDPOINT),
      s3Bucket: readStr('S3_BUCKET', env.S3_BUCKET),
      s3AccessKeyId: readStr('S3_ACCESS_KEY_ID', env.S3_ACCESS_KEY_ID),
      s3SecretAccessKey: readStr('S3_SECRET_ACCESS_KEY', env.S3_SECRET_ACCESS_KEY),
      s3Region: readStr('S3_REGION', env.S3_REGION)
    }
  };
}
