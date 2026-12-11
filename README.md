# Orbit CRM

A full-stack customer relationship management platform: contacts, accounts, leads,
a drag-and-drop sales pipeline, tasks, activity history, reports and role-based
team management on a PostgreSQL database.

- **Frontend** — React 19, Vite 8, TypeScript, Tailwind CSS, shadcn/ui style components, React Router 7, TanStack Query 5, React Hook Form, Zod, Recharts
- **Backend** — Node.js, Express 4, TypeScript, Zod, Prisma 6, REST API under `/api/v1`
- **Database** — PostgreSQL 16 with Prisma migrations and seed data
- **Security** — server-side sessions, HTTP-only cookies, Argon2id hashing, CSRF double-submit tokens, login rate limiting, Helmet, RBAC enforced on the server
- **Tests** — Vitest + Supertest (API), Vitest + React Testing Library (web), Playwright (end-to-end)

---

## 1. Run it

### Prerequisites

- Node.js 20.19+ (22 or 26 also work)
- PostgreSQL 16 running locally (Homebrew, Postgres.app or Docker)

### Option A — local PostgreSQL

```bash
createdb orbitcrm
cp .env.example .env          # then edit DATABASE_URL if needed
npm install
npx prisma migrate deploy     # apply migrations
npm run db:seed               # seed development data
npm run dev                   # API + web together
```

### Option B — Docker PostgreSQL

```bash
docker compose up -d
cp .env.example .env
# set DATABASE_URL="postgresql://orbit:orbit@localhost:5432/orbitcrm?schema=public"
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open **http://localhost:5173** and sign in with the development administrator:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@orbitcrm.dev` | `OrbitAdmin@123` |
| Sales manager | `manager@orbitcrm.dev` | `OrbitDemo@123` |
| Sales representative | `rohan@orbitcrm.dev` | `OrbitDemo@123` |
| Sales representative | `neha@orbitcrm.dev` | `OrbitDemo@123` |
| Sales representative | `karan@orbitcrm.dev` | `OrbitDemo@123` |

The administrator password can be changed with `SEED_ADMIN_PASSWORD` in `.env`
before seeding. Demo passwords exist only for development.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | API on `:4000` and web on `:5173` at the same time |
| `npm run dev:api` / `npm run dev:web` | Run one side only |
| `npm run build` | Type-check and build both apps |
| `npm run db:migrate` | Create and apply a migration (development) |
| `npm run db:deploy` | Apply existing migrations (production) |
| `npm run db:seed` | Wipe and reseed development data |
| `npm run db:reset` | Reset the database and reseed |
| `npm run db:studio` | Open Prisma Studio |
| `npm test` | API + web test suites |
| `npm run test:e2e` | Playwright end-to-end workflows |
| `npm run typecheck` | Type-check API and web |

The Vite dev server proxies `/api` to `http://127.0.0.1:4000`, so cookies stay
first-party in development. For a separate origin set `CORS_ORIGIN` and
`VITE_API_URL`.

---

## 2. Modules

| Module | What works |
| --- | --- |
| Dashboard | 8 live metrics, revenue trend, lead acquisition, pipeline breakdown, lead funnel, deal performance, recent activity, upcoming tasks, date range |
| Contacts | CRUD, search, status/company/owner filters, sorting, pagination, profile with deals, tasks, activity and notes |
| Companies | CRUD, contacts and deals tabs, account activity, notes, revenue rollup |
| Leads | CRUD, sources, values, assignment, notes, follow-up tasks, transactional conversion to contact + optional deal |
| Pipeline | Kanban across Qualification → Proposal → Negotiation → Won → Lost, drag and drop, optimistic update, lost reasons, open pipeline / won revenue / win rate / average deal |
| Tasks | CRUD, priorities, statuses, due dates, links to contacts/leads/deals, completion, overdue filter, stats |
| Activities | Calls, emails, meetings and notes attached to records, shown on every detail page |
| Reports | 7 reports with date filters, charts, summary metrics, tables and CSV export |
| Team | Admin-only account creation and editing, role assignment, deactivation, record counts |
| Settings | Profile, workspace info, currency (INR default), locale, timezone, password, theme |

### Roles

| Capability | Administrator | Sales manager | Sales representative |
| --- | --- | --- | --- |
| View all records | Yes | Yes | Only assigned |
| Create/edit records | Yes | Yes | Own records |
| Manage pipeline, tasks, activities | Yes | Yes | Own records |
| View team directory | Yes | Yes | No |
| Create / edit / deactivate users | Yes | No | No |
| Change workspace settings | Yes | No | No |

Authorization is enforced by the API for every request — the UI is not trusted.

---

## 3. Project structure

```
orbit-crm/
  apps/
    api/
      src/
        config/        env loading and validation
        controllers/   request handlers
        lib/           Prisma client and shared types
        middleware/    auth, CSRF, validation, rate limits, errors
        routes/        /api/v1 route modules
        services/      business logic and scoped queries
        tests/         Vitest + Supertest API tests
        utils/         errors, responses, dates, access rules
        app.ts         Express app factory
        index.ts       HTTP server
    web/
      src/
        components/    ui primitives, charts, layout, shared widgets
        forms/         React Hook Form + Zod dialogs
        hooks/         auth, theme, options, debounce
        lib/           API client, formatting, helpers
        pages/         dashboard, contacts, companies, leads, pipeline,
                       tasks, activities, reports, team, settings, login
        services/      typed API clients
        tests/         React Testing Library tests
        types/         shared TypeScript types
  prisma/
    schema.prisma
    migrations/
    seed.ts
  e2e/                 Playwright specs
  docker-compose.yml
  playwright.config.ts
  .env.example
```

---

## 4. API

Base URL: `http://localhost:4000/api/v1`

All responses use `{ "success": true, "data": ..., "meta": ... }` or
`{ "success": false, "error": { "code", "message", "details" } }`.

Authentication uses the `orbit_session` HTTP-only cookie. State-changing requests
must send the `orbit_csrf` cookie value in the `x-csrf-token` header. The browser
client fetches `GET /auth/csrf` before its first write.

| Area | Endpoints |
| --- | --- |
| Health | `GET /health` |
| Auth | `GET /auth/csrf`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `POST /auth/me/password` |
| Dashboard | `GET /dashboard?from&to` |
| Contacts | `GET /contacts`, `GET /contacts/options`, `GET /contacts/:id`, `POST /contacts`, `PATCH /contacts/:id`, `DELETE /contacts/:id` |
| Companies | `GET /companies`, `GET /companies/options`, `GET /companies/industries`, `GET /companies/:id`, `POST /companies`, `PATCH /companies/:id`, `DELETE /companies/:id` |
| Leads | `GET /leads`, `GET /leads/options`, `GET /leads/:id`, `POST /leads`, `PATCH /leads/:id`, `DELETE /leads/:id`, `POST /leads/:id/convert` |
| Deals | `GET /deals`, `GET /deals/options`, `GET /deals/pipeline`, `GET /deals/:id`, `POST /deals`, `PATCH /deals/:id`, `PATCH /deals/:id/stage`, `DELETE /deals/:id` |
| Tasks | `GET /tasks`, `GET /tasks/stats`, `GET /tasks/:id`, `POST /tasks`, `PATCH /tasks/:id`, `PATCH /tasks/:id/status`, `DELETE /tasks/:id` |
| Activities | `GET /activities`, `POST /activities`, `PATCH /activities/:id`, `DELETE /activities/:id` |
| Notes | `POST /notes`, `DELETE /notes/:id` |
| Reports | `GET /reports/:type`, `GET /reports/:type/export` |
| Users | `GET /users`, `GET /users/options`, `GET /users/:id`, `GET /users/:id/performance`, `POST /users`, `PATCH /users/:id`, `POST /users/:id/deactivate` |
| Settings | `GET /settings`, `PATCH /settings`, `PATCH /settings/profile` |
| Meta | `GET /meta/options` (users, companies, contacts, leads, deals, industries, settings) |

List endpoints accept `page`, `pageSize`, `search`, `sort`, `order` plus resource
filters (`status`, `source`, `stage`, `priority`, `ownerId`, `assigneeId`,
`overdue`, `from`, `to`).

Report types: `sales-performance`, `lead-conversion`, `revenue`,
`deal-performance`, `employee-performance`, `customer-growth`, `pipeline`.

---

## 5. Database

Prisma models: `User`, `Session`, `Company`, `Contact`, `Lead`, `Deal`, `Task`,
`Activity`, `Note`, `AppSetting`.

- Primary keys are CUIDs; foreign keys use `SetNull` for business links and
  `Cascade` for dependent records (sessions, notes, activities).
- `Contact.email` and `User.email` are unique.
- Indexes cover foreign keys, statuses, stages, due dates and timestamps.
- Lead conversion runs inside `prisma.$transaction` so a contact and deal are
  created atomically, and a lead can never be converted twice.
- Won/lost transitions set `closedAt`; only `WON` deals count as realised revenue.

Seed data: 1 administrator, 1 manager, 3 representatives, 1 deactivated account,
8 companies, 16 contacts (one converted from a lead), 15 leads, 13 deals,
15 tasks, 21 activities and 6 notes.

---

## 6. Tests

```bash
npm test              # 25 API tests + 6 web tests
npm run test:e2e      # Playwright: auth, contact creation, lead conversion,
                      # pipeline drag and drop, task completion, CSV export
```

API tests use the same PostgreSQL database and clean up the records they create.
Run `npm run db:seed` beforehand if the seed data is missing.

---

## 7. Security notes

- Passwords hashed with Argon2id (19 MiB, 2 iterations, parallelism 1).
- Sessions are random 32-byte tokens; only a SHA-256 hash is stored, expiration
  after `SESSION_TTL_HOURS` (24 by default), invalid sessions are deleted.
- Cookies: `httpOnly`, `sameSite=lax`, `secure` controlled by `COOKIE_SECURE`.
- CSRF: double-submit cookie checked on every `POST`, `PATCH`, `DELETE`.
- Login is rate limited to 10 failed attempts per 15 minutes per IP.
- Helmet security headers, CORS allow-list, Zod validation on every write,
  centralized error handling that never returns password hashes or secrets.
- `.env` is git-ignored; `.env.example` documents every variable.

For production, set `NODE_ENV=production`, a strong database password, HTTPS with
`COOKIE_SECURE=true`, and serve the built web app behind a reverse proxy that
forwards `/api` to the API service.

---

## 8. Known limitations

- Single organisation per deployment (no multi-tenant isolation).
- Email notifications and external calendar sync are not implemented.
- CSV export covers the report currently selected; PDF export is not included.
- Avatar uploads are not implemented (initials are generated instead).
