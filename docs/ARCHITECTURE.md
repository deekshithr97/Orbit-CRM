# Orbit CRM — Architecture

This document describes the system as built. Every claim here was checked against the source code.

## Overview

Orbit CRM is a single-organization, full-stack CRM. A React single-page app talks to an Express REST API over `/api/v1`. The API owns all access rules. The browser never decides who may see a record.

```mermaid
flowchart TD
    FE["React Frontend<br/>(Vite, TypeScript, TanStack Query)"]
    REST["REST API<br/>/api/v1"]
    EX["Express Backend<br/>(TypeScript)"]
    MID["Middleware<br/>Helmet · CORS · JSON · cookies<br/>rate limit · CSRF · attachUser"]
    AUTH["Authentication & Authorization<br/>server sessions · RBAC"]
    SVC["Business Services<br/>contacts · companies · leads · deals<br/>tasks · activities · reports · users"]
    ORM["Prisma ORM<br/>(Prisma 6)"]
    DB[("PostgreSQL 16")]

    FE -->|"HTTP + cookies"| REST
    REST --> EX
    EX --> MID
    MID --> AUTH
    AUTH --> SVC
    SVC --> ORM
    ORM --> DB
```

## Request lifecycle

1. The browser sends a request with the session cookie (and the CSRF header on writes).
2. `apps/api/src/app.ts` applies Helmet headers, CORS for configured origins, JSON parsing (1 MB limit), and cookie parsing.
3. `GET /api/v1/health` is answered directly. All other `/api/v1` routes go through the API rate limiter, the CSRF check, and `attachUser`.
4. `attachUser` reads the session cookie, hashes the token, loads the session and user from PostgreSQL, and rejects expired sessions and deactivated users. Public auth routes (`/auth/csrf`, `/auth/login`) stay reachable without a session; every resource route requires one.
5. Route files validate input with Zod schemas, then call a controller. Controllers stay thin; services hold the business rules.
6. Services scope every query by the caller's role (see RBAC below), then run Prisma queries.
7. Responses use a consistent envelope: `{ success, data }` on success and `{ success, error }` on failure. List endpoints add pagination fields.

## Authentication flow

- Passwords are hashed with Argon2id (`apps/api/src/services/auth.service.ts`). Login always verifies against a hash (a dummy hash for unknown emails) so timing does not reveal which emails exist.
- On login the server creates a random token, stores only its hash in the `Session` table with an expiry (`SESSION_TTL_HOURS`, default 24), and sets an HTTP-only session cookie (`orbit_session`).
- The CSRF cookie (`orbit_csrf`) is a separate double-submit token. It rotates on every login. Write requests must send it back in the `x-csrf-token` header.
- Logout deletes the session row. Changing a password deletes the user's other sessions.
- Login is rate limited per process (in-memory store). That is correct for one API instance; a multi-instance deployment needs a shared store.
- Production refuses to start with `COOKIE_SECURE=false`. `TRUST_PROXY` stays off unless set to the real proxy hop count or address list.

## Authorization (RBAC)

Three roles exist: `ADMIN`, `SALES_MANAGER`, `SALES_REP` (`apps/api/src/utils/access.ts`).

- Admins and sales managers see the whole workspace.
- Sales representatives see only records they own or are assigned to. Tasks scope by assignee; activities scope by author.
- Before a write, services check every linked record the caller supplied (contact, company, lead, deal) with `assertCanAccessLinkedRecords`. A representative cannot attach a note, activity, deal, or task to someone else's record. Foreign records get `403`.
- User management and workspace settings changes are admin-only.
- Report user lists and employee option lists are scoped the same way, so a representative cannot enumerate colleagues or their emails.

## Database relationships

Models (`prisma/schema.prisma`): `User`, `Session`, `Company`, `Contact`, `Lead`, `Deal`, `Task`, `Activity`, `Note`, `AppSetting` (singleton row, id `singleton`).

- `Company`, `Contact`, `Lead`, and `Deal` each have an optional `ownerId` → `User` (`onDelete: SetNull`).
- `Contact` belongs to an optional `Company`. `Deal` links an optional `Contact` and `Company`.
- `Lead` keeps `convertedContactId` / `convertedDealId` after conversion.
- `Task` has a required assignee and optional links to contact, lead, or deal.
- `Activity` and `Note` attach to contact, company, lead, or deal, and cascade-delete with their parent record.
- `Session` cascades with its user.

## Lead conversion transaction

`POST /api/v1/leads/:id/convert` runs in one Prisma transaction (`convertLead` in `apps/api/src/services/lead.service.ts`):

1. Load the lead inside the transaction. Reject when already converted (conflict) or unqualified (bad request).
2. Create a contact from the lead, or update the existing contact when the caller supplies one — only after checking that contact's owner against the caller.
3. Optionally create a deal.
4. Mark the lead converted with timestamps and the new record ids, and log a "Lead converted" activity.

If any step fails, the transaction rolls back. No partial contact or deal can remain.

## API organization

Base path `/api/v1`. One router file per resource under `apps/api/src/routes/`; services under `apps/api/src/services/`; Zod validators under `apps/api/src/validators/`.

| Area | Endpoints |
| --- | --- |
| Auth | `GET /auth/csrf`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH /auth/me`, `POST /auth/me/password` |
| Dashboard | `GET /dashboard` |
| Contacts | `GET/POST /contacts`, `GET/PATCH/DELETE /contacts/:id`, `GET /contacts/options` |
| Companies | `GET/POST /companies`, `GET/PATCH/DELETE /companies/:id`, `GET /companies/options`, `GET /companies/industries` |
| Leads | `GET/POST /leads`, `GET/PATCH/DELETE /leads/:id`, `POST /leads/:id/convert`, `GET /leads/options` |
| Deals | `GET/POST /deals`, `GET/PATCH/DELETE /deals/:id`, `PATCH /deals/:id/stage`, `GET /deals/pipeline`, `GET /deals/options` |
| Tasks | `GET/POST /tasks`, `GET/PATCH/DELETE /tasks/:id`, `PATCH /tasks/:id/status`, `GET /tasks/stats` |
| Activities | `GET/POST /activities`, `PATCH/DELETE /activities/:id` |
| Notes | mounted at `/notes` |
| Reports | `GET /reports/:type`, `GET /reports/:type/export` (CSV) |
| Users | `GET/POST /users`, `GET/PATCH /users/:id`, `POST /users/:id/deactivate`, `GET /users/:id/performance`, `GET /users/options` |
| Settings | `GET/PATCH /settings`, `PATCH /settings/profile` |
| Meta | `GET /meta/options` |

Report types: `sales-performance`, `lead-conversion`, `revenue`, `deal-performance`, `employee-performance`, `customer-growth`, `pipeline`.

## Frontend structure

- React 19 + Vite + TypeScript, Tailwind CSS, TanStack Query for server state.
- Pages lazy-load by route (`React.lazy` + `Suspense`); vendor code splits into react and charts chunks.
- The API client reads the CSRF cookie before every write request, so the login-time rotation needs no UI change.
- Theme (light/dark/system) is a user preference stored in the browser.

## Known limits

- Single organization. No multi-tenancy.
- Rate limiting is per-process (in-memory).
- No email notifications, calendar sync, PDF export, or avatar uploads.
