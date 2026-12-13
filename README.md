# KejaLens™ — Development Starter

**Find. Rent. Buy. Invest. See Property Clearly.**  
Designed by Ellines Tech.

This is the initial monorepo foundation for KejaLens. It is a development scaffold, not a production-ready marketplace.

## Approved baseline
- Web: Next.js + React + TypeScript
- API: NestJS + Fastify
- Database: PostgreSQL + PostGIS
- Search: Meilisearch
- Delivery: installable PWA (implementation follows)
- Local infrastructure: Docker Compose

## Repository layout
- `apps/web` — public marketplace frontend
- `apps/api` — backend API
- `database` — Prisma schema and migrations
- `infra` — local service configuration
- `docs` — architecture and delivery notes

## Requirements
- Node.js 22 LTS
- npm 10+
- Docker Engine and Docker Compose plugin

## Start infrastructure
```bash
cp .env.example .env
docker compose up -d postgres meilisearch
```

## Install and run
```bash
npm install
npm run dev
```
Web: http://localhost:3000  
API: http://localhost:4000/api/v1/health

## Important
- Do not add real customer data or production secrets to this repository.
- Do not enable rent/deposit collection, property negotiation, estate agency, property management, or conveyancing in Stage 1.
- Verification labels must describe exactly what was checked; identity checks do not prove ownership or title.
- Integrations such as M-Pesa, Paystack, maps, email/SMS and object storage remain unselected until explicitly approved.
- Before production, complete security review, Kenyan legal review, privacy/ODPC assessment, operational readiness, backups, monitoring and deployment hardening.

## First milestone
Establish a reproducible local development environment, then implement public property discovery and the listing lifecycle behind tested API contracts.
