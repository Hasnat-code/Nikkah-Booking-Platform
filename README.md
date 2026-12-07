# Grand Jame Masjid Bahria Town Lahore: Nikah Booking & Management System

Full-stack TypeScript MERN application for Nikah slot booking, 16-state application review, Rs. 1,000 fee proof verification, eight-CNIC private document checks, QR gate receipts, registration certificate delivery, and Chatwoot, n8n, and vChat integrations.

## Workspace Layout

- `frontend/`: React + TypeScript + Vite frontend with GSAP 3.13, DrawSVGPlugin, SplitText, Lenis, and multi-page routing.
- `backend/`: Node.js + Express + TypeScript + Mongoose backend with Zod validation, RBAC, private storage, PDF/QR receipts, and Vitest + Supertest integration tests.
- `backend/docker-compose.yml` (and root `docker-compose.yml`): Local MongoDB 7 single-node replica set (`rs0`) for atomic transactions.

Each folder (`frontend/` and `backend/`) can also be opened and run independently with its own `package.json`, `.env`, and `README.md`.

## Prerequisites

- Node.js 20+
- npm 10+
- MongoDB 7 (local install or `docker compose up -d`)

## Setup

1. Install dependencies across the root workspace, frontend, and backend:

```bash
npm install
```

2. Copy environment templates:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

3. Start local MongoDB with replica set support (optional if using your own `MONGODB_URI`):

```bash
docker compose up -d
```

4. Seed admin accounts, published FAQs, default settings, and sample records:

```bash
npm run seed
```

5. Start the backend and frontend together:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`. Backend runs at `http://localhost:5000`.

## Default Seeded Staff Accounts

All seeded demo accounts use password `Password@123` (change immediately in production):

- `superadmin@grandjamiamasjid.pk` (`SuperAdmin`)
- `booking@grandjamiamasjid.pk` (`BookingAdmin`)
- `finance@grandjamiamasjid.pk` (`FinanceAdmin`)
- `documents@grandjamiamasjid.pk` (`DocumentAdmin`)
- `support@grandjamiamasjid.pk` (`SupportAdmin`)
- `security@grandjamiamasjid.pk` (`SecurityReception`)
- `hamza.tariq@example.pk` (`Applicant`)

## Integration Configuration (`backend/.env`)

Leave any integration key blank or set `INTEGRATION_MOCK_MODE=true` to log outbound payloads locally without calling external APIs.

- **Chatwoot:** Set `CHATWOOT_ENABLED=true`, `CHATWOOT_BASE_URL`, `CHATWOOT_API_ACCESS_TOKEN`, `CHATWOOT_ACCOUNT_ID`, `CHATWOOT_INBOX_ID`, and `CHATWOOT_WEBHOOK_SECRET`. Point Chatwoot webhooks to `POST /api/v1/integrations/chatwoot/webhook`.
- **n8n:** Set `N8N_ENABLED=true`, `N8N_BASE_URL`, `N8N_API_KEY`, `N8N_WEBHOOK_BOOKING_EVENT`, `N8N_WEBHOOK_REMINDER_CRON`, `N8N_WEBHOOK_ESCALATION`, and `N8N_CALLBACK_SECRET`. Configure n8n scheduled reminders to call `POST /api/v1/integrations/n8n/callback` with header `x-n8n-callback-secret`.
- **vChat (WhatsApp Business):** Set `VCHAT_ENABLED=true`, `VCHAT_API_BASE_URL`, `VCHAT_API_KEY`, `VCHAT_WABA_ID`, `VCHAT_PHONE_NUMBER_ID`, `VCHAT_WEBHOOK_VERIFY_TOKEN`, and `VCHAT_WEBHOOK_SECRET`. Configure vChat webhooks to `GET/POST /api/v1/integrations/vchat/webhook`.
- **AI Assistant:** Set `LLM_ENABLED=true`, `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL`. Answers remain grounded in published `faqs` records.

## Verification & Test Commands

Run TypeScript checks across frontend and backend:

```bash
npm run lint
```

Run the automated Vitest + Supertest suite (uses `mongodb-memory-server`, no external MongoDB required):

```bash
npm test
```

Build production bundles:

```bash
npm run build
```
