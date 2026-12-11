# Orbit CRM

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)

A modern, full-stack Customer Relationship Management platform built with React, TypeScript, Node.js, Express and PostgreSQL.

Sales teams lose track of customers in spreadsheets and inboxes. Orbit CRM gives a small business one workspace for contacts, companies, leads, deals, tasks, and activity history — with role-based access so each representative sees only their own records.

**For:** small businesses · sales teams · customer relationship managers · sales representatives

[Features](#features) · [Product Demo](#product-demo) · [Screenshots](#screenshots) · [Quick start](#quick-start) · [Architecture](docs/ARCHITECTURE.md) · [API](#api) · [Testing](#testing) · [Security](#security) · [Limitations](#limitations)

---

## Screenshots

### Dashboard

![Orbit CRM analytics dashboard with revenue trend, pipeline breakdown, and key metrics](docs/screenshots/dashboard.png)

*Live metrics, revenue trend, and pipeline breakdown. Optional dark theme below.*

![Orbit CRM dashboard in dark theme](docs/screenshots/dashboard-dark.png)

### Customer Management

| Contacts | Leads |
| --- | --- |
| ![Contacts management page](docs/screenshots/contacts.png) | ![Leads management page](docs/screenshots/leads.png) |

*Contacts with search, filters, and pagination. Leads with sources, values, and one-click conversion.*

### Sales Pipeline

![Kanban sales pipeline with drag-and-drop deal stages](docs/screenshots/pipeline.png)

*Drag-and-drop Kanban across Qualification, Proposal, Negotiation, Won, and Lost.*

### Task Management

![Task management page with priorities and due dates](docs/screenshots/tasks.png)

*Tasks with priorities, statuses, due dates, and links to contacts, leads, and deals.*

### Business Intelligence

![Reports page with sales analytics and charts](docs/screenshots/reports.png)

*Seven scoped reports with CSV export.*

### Team and Administration

| Team | Settings |
| --- | --- |
| ![Team and access management page](docs/screenshots/team.png) | ![Application settings page](docs/screenshots/settings.png) |

*Role-based team management and workspace settings.*

---

## Product Demo

[![Orbit CRM product demo — watch the 60-second 1080p video](docs/media/orbit-crm-product-demo-poster.png)](https://github.com/deekshithr97/Orbit-CRM/releases/tag/v1.0.0-rc.2)

*Orbit CRM — Manage Customers. Track Opportunities. Grow Relationships.* A **60-second product demo in 1080p (1920×1080)**, built with OpenMotion from the real application screenshots above. Click the preview to open the [v1.0.0-rc.2 release](https://github.com/deekshithr97/Orbit-CRM/releases/tag/v1.0.0-rc.2), where you can watch or download the MP4 and the editable OpenMotion project.

- **Video:** `orbit-crm-product-demo.mp4` — 60 seconds, 1920×1080, H.264 + AAC (release asset, not stored in Git history because of its size)
- **Captions:** [`docs/media/orbit-crm-product-demo.srt`](docs/media/orbit-crm-product-demo.srt)
- **SHA-256 (MP4):** `c487016c4471d7df94836448c39f02c43904d06c4475bf45e5a76dcd334fbfea`

---

## Features

1. **Analytics dashboard** — customers, contacts, leads, open opportunities, pipeline value, won revenue, conversion rate, pending tasks, revenue trend, pipeline breakdown, lead acquisition, lead funnel, deal performance, recent activity, upcoming tasks, and date-range filters.
2. **Contact management** — CRUD, search, status/company/owner filters, sorting, pagination, and profile pages with deals, tasks, activities, and notes.
3. **Company management** — CRUD with contacts and deals tabs, account activity, notes, and revenue rollup.
4. **Lead management** — CRUD, sources, estimated values, assignment, notes, follow-up tasks, and transactional conversion to a contact plus an optional deal. Double conversion is rejected.
5. **Drag-and-drop sales pipeline** — Qualification → Proposal → Negotiation → Won → Lost, optimistic updates, lost-reason capture, and live stage totals.
6. **Task management** — CRUD, priorities, statuses, due dates, assignees, record links, completion, overdue filter, and stats.
7. **Activity tracking** — calls, emails, meetings, and notes attached to contacts, companies, leads, and deals, shown on every detail page.
8. **Sales reports** — sales performance, lead conversion, revenue, deal performance, employee performance, customer growth, and pipeline reports, with CSV export.
9. **User management** — create, edit, deactivate, and assign roles; per-person performance views.
10. **Role-based permissions** — administrators and sales managers see the workspace; sales representatives see only records assigned to them. Enforced on the server for every endpoint and linked record.
11. **Application settings** — profile editing, workspace settings, password change, and light/dark/system theme preferences.

## Technology architecture

**Frontend:** React 19 · Vite 8 · TypeScript · Tailwind CSS · TanStack Query · React Router · Recharts

**Backend:** Node.js 20+ · Express 4 · TypeScript · REST API under `/api/v1` · Zod validation

**Database:** PostgreSQL 16 · Prisma 6 ORM · versioned migrations

**Security:**
- Argon2id password hashing
- HTTP-only session cookies with server-side sessions (only token hashes stored)
- CSRF double-submit tokens that rotate on login
- Role-based access control (RBAC) enforced server-side
- Login and API rate limiting · Helmet headers · production refuses insecure cookies

**Testing:** Vitest · Supertest · React Testing Library · Playwright

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the request lifecycle, auth flow, RBAC rules, schema, and the lead-conversion transaction.

## Quick start

### Prerequisites

- Node.js 20.19+ (20, 22, or newer)
- PostgreSQL 16 — local install (Homebrew, Postgres.app) or Docker
- npm

### 1. Database

Option A — Docker (recommended for a clean start):

```bash
docker compose up -d
```

This starts PostgreSQL 16 with user `orbit`, password `orbit`, database `orbitcrm` on port 5432.

Option B — local PostgreSQL:

```bash
createdb orbitcrm
```

### 2. Environment

```bash
cp .env.example .env
```

Then edit `.env` before you seed. Set a real local `DATABASE_URL` and your own seed passwords. The values below are placeholders — replace them with your own local values and never commit a real `.env` file:

```bash
DATABASE_URL="postgresql://orbit:<local-db-password>@localhost:5432/orbitcrm?schema=public"
SEED_ADMIN_EMAIL="admin@orbitcrm.dev"
SEED_ADMIN_PASSWORD="<your-strong-admin-password>"
SEED_DEMO_PASSWORD="<your-strong-demo-password>"
```

Both seed passwords (`SEED_ADMIN_PASSWORD` for the administrator and `SEED_DEMO_PASSWORD` for the manager and sales representatives) must meet the seed's strength requirements:

- at least 12 characters
- one upper-case letter
- one lower-case letter
- one number
- one symbol

The seed checks both passwords **before** it clears any data. If either password is missing or weak, seeding stops with an error and no data is deleted.

> **Warning:** `npm run db:seed` deletes all existing application data and recreates it from synthetic sample data. It is for local development only. **Never run it against a production database.**

### 3. Install, migrate, seed

```bash
npm install
npx prisma migrate deploy
npm run db:seed
```

### 4. Run

```bash
npm run dev          # API on :4000 and web on :5173 together
# or separately:
npm run dev:api
npm run dev:web
```

Open **http://localhost:5173** and sign in with the accounts you seeded:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | value of `SEED_ADMIN_EMAIL` in your `.env` (example default: `admin@orbitcrm.dev`) | value of `SEED_ADMIN_PASSWORD` in your `.env` |
| Sales manager | `manager@orbitcrm.dev` | value of `SEED_DEMO_PASSWORD` in your `.env` |
| Sales representatives | `rohan@orbitcrm.dev`, `neha@orbitcrm.dev`, `karan@orbitcrm.dev` | value of `SEED_DEMO_PASSWORD` in your `.env` |

There are no published default passwords. The ones you set in `.env` are yours alone. In development the login page lists the account emails (never passwords) to help you pick one.

The Vite dev server proxies `/api` to the API, so cookies stay first-party. For a separate origin, set `CORS_ORIGIN` and `VITE_API_URL` in `.env`.

### 5. Production build

```bash
npm run build
npm run start -w @orbit/api   # serves the API; serve apps/web/dist with any static host
```

Behind HTTPS set `COOKIE_SECURE=true`. Set `TRUST_PROXY` only to your real proxy hop count or address list.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | API (:4000) + web (:5173) together |
| `npm run dev:api` / `npm run dev:web` | Run one side only |
| `npm run build` | Build API and web for production |
| `npm run typecheck` | Type-check API and web |
| `npm test` | API + web unit/integration suites |
| `npm run test:api` | API tests only |
| `npm run test:web` | Web tests only |
| `npm run test:e2e` | Playwright end-to-end workflows |
| `npx prisma validate` | Validate the Prisma schema |
| `npx prisma migrate deploy` | Apply migrations (production-safe) |
| `npm run db:seed` | **Dev only:** wipe and reseed synthetic data |
| `npm run db:reset` | **Dev only:** reset database and reseed |
| `npm run db:studio` | Open Prisma Studio |

## Testing

Verified on the current `main` tree for `v1.0.0-rc.1` (Node 20+ tooling, local PostgreSQL). Re-run these commands locally to confirm the same results:

| Suite | Command | Result |
| --- | --- | --- |
| API (Vitest + Supertest) | `npm run test:api` | 33 passed |
| Web (Vitest + React Testing Library) | `npm run test:web` | 6 passed |
| Browser (Playwright, Chromium) | `npm run test:e2e` | 9 passed |
| Type check | `npm run typecheck` | pass |
| Prisma schema | `npx prisma validate` | valid |
| Production build | `npm run build` | pass |
| Dependency audit | `npm audit` | 0 vulnerabilities |

API and browser tests need a migrated, seeded local database and `SEED_ADMIN_PASSWORD` / `SEED_DEMO_PASSWORD` in `.env` (the test harness loads the root `.env`).

## API

Base path: `/api/v1`. All resource routes require a session cookie. Writes require the `x-csrf-token` header matching the `orbit_csrf` cookie. Responses use `{ success, data }` / `{ success, error }`.

| Area | Endpoints |
| --- | --- |
| Health | `GET /health` |
| Auth | `GET /auth/csrf` · `POST /auth/login` · `POST /auth/logout` · `GET/PATCH /auth/me` · `POST /auth/me/password` |
| Dashboard | `GET /dashboard` |
| Contacts | `GET/POST /contacts` · `GET/PATCH/DELETE /contacts/:id` · `GET /contacts/options` |
| Companies | `GET/POST /companies` · `GET/PATCH/DELETE /companies/:id` · `GET /companies/options` · `GET /companies/industries` |
| Leads | `GET/POST /leads` · `GET/PATCH/DELETE /leads/:id` · `POST /leads/:id/convert` · `GET /leads/options` |
| Deals | `GET/POST /deals` · `GET/PATCH/DELETE /deals/:id` · `PATCH /deals/:id/stage` · `GET /deals/pipeline` · `GET /deals/options` |
| Tasks | `GET/POST /tasks` · `GET/PATCH/DELETE /tasks/:id` · `PATCH /tasks/:id/status` · `GET /tasks/stats` |
| Activities | `GET/POST /activities` · `PATCH/DELETE /activities/:id` |
| Reports | `GET /reports/:type` · `GET /reports/:type/export` (CSV) |
| Users | `GET/POST /users` · `GET/PATCH /users/:id` · `POST /users/:id/deactivate` · `GET /users/:id/performance` · `GET /users/options` |
| Settings | `GET/PATCH /settings` · `PATCH /settings/profile` |
| Meta | `GET /meta/options` |

Report types: `sales-performance`, `lead-conversion`, `revenue`, `deal-performance`, `employee-performance`, `customer-growth`, `pipeline`.

Example — sign in, then list your scoped contacts:

```bash
# 1) get a CSRF cookie, then log in (cookies stored by curl)
curl -c cookies.txt http://localhost:4000/api/v1/auth/csrf
CSRF=$(grep orbit_csrf cookies.txt | awk '{print $7}')
curl -b cookies.txt -c cookies.txt -H "x-csrf-token: $CSRF" -H "Content-Type: application/json" \
  -d '{"email":"admin@orbitcrm.dev","password":"<your SEED_ADMIN_PASSWORD>"}' \
  http://localhost:4000/api/v1/auth/login

# 2) list contacts (representatives only see their own records)
curl -b cookies.txt "http://localhost:4000/api/v1/contacts?page=1&pageSize=10&search=rao"
```

## Security

See [docs/ARCHITECTURE.md — Authentication and Authorization](docs/ARCHITECTURE.md#authentication-flow). In short: Argon2id hashing, server-side sessions with hashed tokens, HTTP-only cookies, rotating CSRF tokens, login rate limiting, Helmet, server-enforced RBAC with per-record linked checks, and a production check that refuses insecure cookies. Dependency audit for this release: 0 vulnerabilities.

Rules for contributors:

- Never commit `.env` or any real credential. `.env.example` holds placeholders only.
- Never run `npm run db:seed` or `npm run db:reset` outside local development.
- In production set `COOKIE_SECURE=true` behind HTTPS and set `TRUST_PROXY` only to the real proxy hops.

## Limitations

- Single-organization deployment (no multi-tenancy).
- No built-in email notifications.
- No external calendar integration.
- No PDF report export (CSV only).
- No avatar uploads (initials avatars only).
- Rate limiting is in-memory per API process; multi-instance deployments need a shared store.
- This is a release candidate (`v1.0.0-rc.1`), not a stable production release.

## Developer documentation

- [Architecture](docs/ARCHITECTURE.md) — request lifecycle, auth, RBAC, schema, conversion transaction, API map
- [Database schema](prisma/schema.prisma)
- [Changelog](CHANGELOG.md)
- [Testing](#testing) — suites and verified results

## License

Sample data is synthetic; no real customer data ships with this project. No license file is included in this release candidate yet.
