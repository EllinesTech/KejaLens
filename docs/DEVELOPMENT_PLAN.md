# Development Plan

## Milestone 0 — Foundation
- Install dependencies and start PostGIS/PostgreSQL and Meilisearch with Docker Compose.
- Confirm web and API start locally.
- Add linting, formatting, automated tests and CI.
- Add Prisma migration workflow and PostGIS SQL migration strategy.
- Add API contract documentation.

## Milestone 1 — Marketplace vertical slice
- Public listing model and validation.
- Advertiser account and listing draft workflow.
- Admin moderation and publish/unpublish.
- Public property detail pages with server-rendered metadata.
- Search and filter results using PostgreSQL first; then synchronize to Meilisearch.

## Milestone 2 — Identity and seeker tools
- Registration, login, email verification and password reset.
- Saved properties, saved searches and enquiry submission.
- Role-based portal navigation and server-side authorization.

## Milestone 3 — Operational readiness
- Media storage adapter and image processing.
- Abuse reporting, audit events, moderation controls.
- Privacy controls, data export/deletion workflows, retention policies.
- PWA manifest, installability and offline-safe shell.

## Milestone 4 — Pilot
- Seed reviewed inventory in selected launch areas.
- Accessibility, performance, security and SEO testing.
- Backups, restore test, monitoring, incident response and deployment runbooks.

## Definition of done
Every feature has server-side authorization, validation, tests, loading/empty/error states, auditability where sensitive, accessible UI, and documented operational impact.
