import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const here = path.dirname(fileURLToPath(import.meta.url));

// Root .env first, then an optional local override in apps/api
dotenv.config({ path: path.resolve(here, '../../../../.env') });
dotenv.config();

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGIN: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(24),
  COOKIE_SECURE: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),
  SEED_ADMIN_EMAIL: z.string().default('admin@orbitcrm.dev'),
  SEED_ADMIN_PASSWORD: z.string().optional(),
  SEED_DEMO_PASSWORD: z.string().optional(),
  TRUST_PROXY: z.string().default('')
});

const parsed = schema.safeParse(process.env);

// Production must use secure cookies. TRUST_PROXY stays off by default:
// set it only to the exact proxy hop count or address list of your deployment.
const trustProxyRaw = parsed.success ? parsed.data.TRUST_PROXY.trim() : '';
const trustProxy =
  trustProxyRaw === '' || trustProxyRaw.toLowerCase() === 'false'
    ? false
    : /^\d+$/.test(trustProxyRaw)
      ? Number(trustProxyRaw)
      : trustProxyRaw.split(',').map((s) => s.trim()).filter(Boolean);

if (parsed.success && parsed.data.NODE_ENV === 'production' && !parsed.data.COOKIE_SECURE) {
  throw new Error(
    'Refusing to start in production with COOKIE_SECURE=false. Set COOKIE_SECURE=true behind HTTPS.',
  );
}

if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
  corsOrigins: parsed.data.CORS_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  sessionTtlMs: parsed.data.SESSION_TTL_HOURS * 60 * 60 * 1000,
  cookieName: 'orbit_session',
  csrfCookieName: 'orbit_csrf',
  trustProxy,
};
