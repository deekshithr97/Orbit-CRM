import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

const app = createApp();

const server = app.listen(env.API_PORT, '127.0.0.1', () => {
  console.log(`[orbit-api] listening on http://127.0.0.1:${env.API_PORT}/api/v1 (${env.NODE_ENV})`);
});

async function shutdown(signal: string) {
  console.log(`[orbit-api] ${signal} received, shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
