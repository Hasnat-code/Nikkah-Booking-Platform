# How to Install and Run This Project

This guide explains how to set up the Grand Jame Masjid Nikah Booking and Management System on a local computer. It covers the frontend, backend, and the MongoDB database required to run the application.

## Requirements

Install these before continuing:

- **Git** to download the project.
- **Node.js 20 or newer** (npm 10 or newer is included with Node.js).
- **Docker Desktop** with Docker Compose, or Docker Engine with the Compose plugin. Docker is the recommended way to run the MongoDB replica set required by the backend.

Check that Node.js, npm, Git, and Docker Compose are available:

```bash
node --version
npm --version
git --version
docker compose version
```

Start Docker Desktop (or the Docker service) before starting MongoDB.

## 1. Download the project

Open a terminal and run:

```bash
git clone https://github.com/Hasnat-code/Nikkah-Booking-Platform.git
cd Nikkah-Booking-Platform
```

Run the remaining commands from the repository's root directory, where this guide and the root `package.json` are located.

## 2. Install dependencies

```bash
npm ci
```

This installs the root, frontend, and backend dependencies using the committed lockfile.

## 3. Create local environment files

Copy the example files:

**macOS / Linux (Bash or similar):**

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

**Windows (PowerShell):**

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

The example settings disable third-party integrations and enable integration mock mode, so Chatwoot, n8n, WhatsApp, email, cloud storage, and AI API credentials are not needed for a basic local run. The frontend is configured to send `/api` requests through the Vite development proxy to the backend.

For local development, the example backend settings are sufficient. For any shared or production deployment, replace the example signing and encryption secrets in `backend/.env` with unique, securely generated values, and configure the required service credentials. Never commit either `.env` file.

## 4. Start MongoDB

From the repository root, start the provided MongoDB 7 replica set:

```bash
docker compose up -d
```

Wait until MongoDB is reported as **healthy** before continuing:

```bash
docker compose ps
```

The backend uses MongoDB transactions, so use the provided replica-set configuration (or configure an equivalent MongoDB replica set). If port `27017` is already in use, stop the other service or change the MongoDB port and the `MONGODB_URI` in `backend/.env` to match.

## 5. Seed local sample data

Run this once after MongoDB is healthy to add the initial accounts and sample data:

```bash
npm run seed
```

The seeded demo accounts and their development password are documented in the **Default Seeded Staff Accounts** section of `README.md`. These credentials are for local development only; change them before using any deployed environment.

## 6. Run the application

From the repository root, start both the backend and frontend:

```bash
npm run dev
```

Open **http://localhost:5173** in your browser. The frontend runs on port `5173`; the backend runs on port `5000`. Keep the terminal open while using the application. Press `Ctrl+C` to stop both development servers.

## Optional checks

Run these from the repository root to type-check, test, or build the project:

```bash
npm run lint
npm test
npm run build
```

## Stop MongoDB

When you are finished, stop the database container without deleting its stored data:

```bash
docker compose down
```

To remove the local database data as well, run `docker compose down -v`; this permanently deletes the MongoDB volume.