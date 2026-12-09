import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { ensureIndexes } from './models/index.js';
import { expireDueReservations } from './services/workflowService.js';

let server;
let expiryTimer;
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`Received ${signal}; shutting down.`);
  if (expiryTimer) clearInterval(expiryTimer);
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await disconnectDatabase();
}

try {
  await connectDatabase();
  await ensureIndexes();
  await expireDueReservations();
  expiryTimer = setInterval(() => {
    expireDueReservations().catch((error) => console.error('Reservation expiry job failed:', error));
  }, 60 * 1000);
  expiryTimer.unref();
  server = app.listen(env.port, () => {
    console.info(`Nikah Booking API listening on http://localhost:${env.port}`);
  });
  process.on('SIGINT', () => shutdown('SIGINT').then(() => process.exit(0)).catch((error) => {
    console.error('Shutdown failed:', error);
    process.exit(1);
  }));
  process.on('SIGTERM', () => shutdown('SIGTERM').then(() => process.exit(0)).catch((error) => {
    console.error('Shutdown failed:', error);
    process.exit(1);
  }));
} catch (error) {
  console.error('API startup failed:', error.message);
  process.exitCode = 1;
}
