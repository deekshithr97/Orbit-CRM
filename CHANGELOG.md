# Changelog

All notable changes to Orbit CRM are recorded here. Dates use ISO format.

## [1.0.0-rc.1] — 2026-12-11

First release candidate. Documentation and repository polish release; the application code is the audited build from the initial commit, plus seed-password hardening described below.

### CRM modules

- Analytics dashboard: customers, contacts, leads, open opportunities, pipeline value, won revenue, conversion rate, pending tasks, revenue trend, pipeline breakdown, lead acquisition, lead funnel, deal performance, recent activity, and upcoming tasks, with date-range filters.
- Contacts: create, read, update, delete; search, status/company/owner filters, sorting, pagination; profile pages with deals, tasks, activities, and notes.
- Companies: CRUD with contacts and deals tabs, account activity, notes, and revenue rollup.
- Leads: CRUD, sources, estimated values, assignment, notes, follow-up tasks, and transactional conversion to a contact plus an optional deal. Double conversion is rejected.
- Sales pipeline: Kanban board (Qualification → Proposal → Negotiation → Won → Lost) with drag and drop, optimistic updates, lost-reason capture, and live totals.
- Tasks: CRUD, priorities, statuses, due dates, links to contacts/leads/deals, completion flow, overdue filter, and stats.
- Activities: calls, emails, meetings, and notes attached to contacts, companies, leads, and deals.
- Reports: sales performance, lead conversion, revenue, deal performance, employee performance, customer growth, and pipeline reports, with CSV export.
- Team administration: user management, role assignment, deactivation, and per-person performance views.
- Settings: profile editing, workspace settings, password change, and theme preferences.

### Authentication and security

- Server-side sessions with HTTP-only cookies; passwords hashed with Argon2id.
- CSRF double-submit tokens that rotate on login.
- Login rate limiting; production refuses to start with insecure cookies.
- Role-based access (admin, sales manager, sales representative) enforced on the server for every list, read, write, and linked-record check.
- Seed passwords now come from `SEED_ADMIN_PASSWORD` / `SEED_DEMO_PASSWORD` environment variables with a strength check that runs before any data is cleared. No reusable default password ships in the code.
- Dependency audit: 0 known vulnerabilities (`npm audit`, full and production-only trees).

### Database

- PostgreSQL 16 with Prisma 6 ORM, versioned migrations, and a development seed with synthetic sample data (companies, contacts, leads, deals, tasks, activities, notes).
- Lead conversion is a single database transaction.

### Testing

- API tests (Vitest + Supertest), web tests (Vitest + React Testing Library), and Playwright end-to-end workflows. See README for the verified counts for this release.

### Known limitations

- Single-organization deployment only.
- No email notifications, external calendar integration, PDF report export, or avatar uploads.
- Rate limiting is per API process; use a shared store for multi-instance deployments.
- This is a release candidate, not a stable production release.
