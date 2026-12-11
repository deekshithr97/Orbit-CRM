import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

declare global {
  // eslint-disable-next-line no-var
  var __orbitPrisma: PrismaClient | undefined;
}

const logLevels = env.NODE_ENV === 'development' ? (['warn', 'error'] as const) : (['error'] as const);

export const prisma =
  global.__orbitPrisma ??
  new PrismaClient({
    log: [...logLevels],
  });

if (env.NODE_ENV !== 'production') {
  global.__orbitPrisma = prisma;
}
