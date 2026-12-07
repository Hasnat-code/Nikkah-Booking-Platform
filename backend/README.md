# Grand Jame Masjid Nikah Backend

Node.js, Express, TypeScript, and MongoDB API server for the Grand Jame Masjid Bahria Town Lahore Nikah Booking and Management System.

## Setup

```bash
npm install
copy .env.example .env
docker compose up -d
npm run seed
npm run dev
```

## Scripts

- `npm run dev`: Start development server with `tsx watch`
- `npm run build`: Compile TypeScript to `dist/`
- `npm run start`: Run compiled production server
- `npm run typecheck`: Typecheck TypeScript without emitting files
- `npm test`: Run Vitest unit and Supertest integration suite
- `npm run seed`: Seed initial staff accounts, FAQs, settings, and sample booking
