import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const boolFromEnv = (defaultVal: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => {
      if (v === undefined || v === '') return defaultVal;
      return v === 'true' || v === '1';
    });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/bahria_nikah'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev_jwt_access_secret_grand_jame_masjid_bahria_2026'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev_jwt_refresh_secret_grand_jame_masjid_bahria_2026'),
  QR_SIGNING_SECRET: z
    .string()
    .min(16)
    .default('dev_qr_signing_secret_grand_jame_masjid_bahria_2026'),
  FILE_SIGNING_SECRET: z
    .string()
    .min(16)
    .default('dev_file_signing_secret_grand_jame_masjid_bahria_2026'),
  CNIC_ENCRYPTION_KEY: z
    .string()
    .min(16)
    .default('dev_cnic_encryption_key_grand_jame_masjid_2026'),
  INTEGRATION_MOCK_MODE: boolFromEnv(true),

  CHATWOOT_ENABLED: boolFromEnv(false),
  CHATWOOT_BASE_URL: z.string().default('https://app.chatwoot.com'),
  CHATWOOT_API_ACCESS_TOKEN: z.string().default(''),
  CHATWOOT_ACCOUNT_ID: z.string().default(''),
  CHATWOOT_INBOX_ID: z.string().default(''),
  CHATWOOT_WEBHOOK_SECRET: z.string().default(''),

  N8N_ENABLED: boolFromEnv(false),
  N8N_BASE_URL: z.string().default(''),
  N8N_API_KEY: z.string().default(''),
  N8N_WEBHOOK_BOOKING_EVENT: z.string().default(''),
  N8N_WEBHOOK_REMINDER_CRON: z.string().default(''),
  N8N_WEBHOOK_ESCALATION: z.string().default(''),
  N8N_CALLBACK_SECRET: z.string().default(''),

  VCHAT_ENABLED: boolFromEnv(false),
  VCHAT_API_BASE_URL: z.string().default(''),
  VCHAT_API_KEY: z.string().default(''),
  VCHAT_WABA_ID: z.string().default(''),
  VCHAT_PHONE_NUMBER_ID: z.string().default(''),
  VCHAT_WEBHOOK_VERIFY_TOKEN: z.string().default(''),
  VCHAT_WEBHOOK_SECRET: z.string().default(''),

  LLM_ENABLED: boolFromEnv(false),
  LLM_BASE_URL: z.string().default('https://api.groq.com/openai/v1'),
  LLM_API_KEY: z.string().default(''),
  LLM_MODEL: z.string().default('llama-3.3-70b-versatile'),

  EMAIL_ENABLED: boolFromEnv(false),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  EMAIL_FROM: z.string().default('Grand Jame Masjid Nikah Desk <nikah@bahriamasjid.example>'),

  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  S3_ENDPOINT: z.string().default(''),
  S3_BUCKET: z.string().default(''),
  S3_ACCESS_KEY_ID: z.string().default(''),
  S3_SECRET_ACCESS_KEY: z.string().default(''),
  S3_REGION: z.string().default('auto')
});

export const env = envSchema.parse(process.env);
