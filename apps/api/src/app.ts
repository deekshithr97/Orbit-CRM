import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { csrf } from './middleware/csrf.js';
import { attachUser } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { apiRateLimiter } from './middleware/rate-limit.js';
import apiRouter from './routes/index.js';
import { ApiError } from './utils/api-error.js';
import { prisma } from './lib/prisma.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.trustProxy !== false) app.set('trust proxy', env.trustProxy);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
        return callback(new ApiError(403, 'FORBIDDEN', 'Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());

  app.get('/api/v1/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ success: true, data: { status: 'ok', database: 'connected', uptime: process.uptime() } });
    } catch {
      res.status(503).json({ success: false, data: { status: 'degraded', database: 'unreachable' } });
    }
  });

  app.use('/api/v1', apiRateLimiter, csrf, attachUser, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
