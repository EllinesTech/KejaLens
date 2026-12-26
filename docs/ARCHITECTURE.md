# KejaLens™ Architecture

**Milestone 0 — Development Foundation**
Designed by Ellines Tech · kejalens.ellines.co.ke

---

## Runtime boundaries

| Boundary | Technology | Role |
|----------|-----------|------|
| `apps/web` | Next.js 15 + React 19 + TypeScript | Public SEO-first marketplace and account-facing UI. Business rules do not live here. |
| `apps/api` | NestJS 10 + Fastify + TypeScript | Versioned JSON API (`/api/v1`). All business rules live here. |
| PostgreSQL 16 + PostGIS 3.4 | Docker | Source of truth for users, listings, permissions, enquiries and audit records. |
| Meilisearch v1.12 | Docker | Derived search index only. PostgreSQL is authoritative; Meilisearch is populated from it. |
| Prisma ORM v6 | npm package | Schema-first database access. Migrations live in `database/migrations/`. |

---

## Monorepo layout

```
./                        repo root — npm workspace root
├── apps/
│   ├── web/               @kejalens/web
│   └── api/               @kejalens/api
├── database/
│   ├── schema.prisma      Single Prisma schema (shared by both apps if needed)
│   └── migrations/        Prisma migration history
├── docs/
├── .github/workflows/     CI pipeline
├── tsconfig.base.json     Strict shared TypeScript settings
├── .eslintrc.json         Shared ESLint (TS-ESLint)
├── .prettierrc            Shared Prettier config
└── docker-compose.yml     Local infrastructure
```

---

## API module structure (Milestone 0)

```
apps/api/src/
├── config/
│   └── env.ts             Zod-validated environment variables (fail-fast at startup)
├── database/
│   ├── prisma.service.ts  PrismaClient as a NestJS injectable service
│   └── database.module.ts Global module — exports PrismaService everywhere
├── search/
│   ├── search.service.ts  MeiliSearch client wrapper
│   └── search.module.ts   Global module — exports SearchService everywhere
├── health/
│   ├── health.controller.ts  GET /health, /health/db, /health/search
│   ├── health.service.ts     Logic for each health check
│   └── health.module.ts
└── modules/
    └── app.module.ts      Root module — imports Database, Search, Health
```

---

## Health endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/health` | Overall status, app version, timestamp |
| `GET /api/v1/health/db` | Prisma `SELECT 1` ping + latency |
| `GET /api/v1/health/search` | Meilisearch health + version + latency |

---

## TypeScript configuration

`tsconfig.base.json` sets strict mode for the entire monorepo:

- `strict: true` (all strict sub-flags on)
- `noImplicitAny`, `noImplicitReturns`, `noFallthroughCasesInSwitch`
- `forceConsistentCasingInFileNames`
- `skipLibCheck: true` (avoids fighting third-party type issues)

Each app extends the base and overrides only what its toolchain requires:
- `apps/web`: `moduleResolution: bundler`, Next.js plugin, `noEmit`
- `apps/api`: `moduleResolution: node10`, `emitDecoratorMetadata`, `outDir: dist`

---

## Environment validation

Both apps use Zod schemas to parse `process.env` at startup. Missing or invalid required variables throw an error with a human-readable message before any service initialises. The schema lives at:
- `apps/api/src/config/env.ts`
- `apps/web/lib/env.ts`

---

## Data model (Milestone 0)

Defined in `database/schema.prisma`:

- **User** — email, passwordHash, fullName, phone, status (PENDING → ACTIVE → SUSPENDED/DELETED)
- **Listing** — slug, title, description, category, status, price, county, locality, bedrooms, bathrooms, land size, advertiser FK

PostGIS geography columns and spatial indexes are not expressible in Prisma's schema DSL. They are added via explicit SQL in migration files. This is noted in the schema with a comment.

---

## Payments architecture (Phase 1B)
Provider-agnostic payment layer under `apps/api/src/payments/`:

- **Providers** (`payments/providers/`) implement a shared `PaymentProviderContract`
  (`isConfigured`, `createPayment`, `verifyPayment`, optional `refund`) using plain `fetch`
  (no provider SDK dependency). Paystack is primary (test mode first; live mode only once
  stored live credentials exist); PayPal is prepared but disabled until credentials exist;
  Pochi la Biashara returns manual M-Pesa instructions for business number +254748255466
  (no provider verification; Super Admin approval only); Equity PayBill is a disabled slot
  that reports unconfigured until its PayBill number is configured (no number is invented).
  IntaSend and Daraja-as-primary are excluded.
- **Activation** (`payments/activation.service.ts`) is the only path that activates a package.
  It claims the `Payment` row idempotently via the `processedAt` stamp, requires a verified
  success, re-checks verified amount/currency against the order, then confirms the payment,
  creates/renews the Subscription with expiry from `package.listingDurationDays`, dispatches the
  `PAYMENT_CONFIRMED` notification and writes audit entries (`payments.activated`,
  `payments.rejected_amount_mismatch`, `payments.rejected_currency_mismatch`).
  Duplicate webhook deliveries and repeated verification calls cannot double-activate.
- **Orchestration** (`payments/payments.service.ts`) resolves settings/config rows (defaults:
  primary PAYSTACK, test mode, all providers disabled until credentials exist), exposes masked
  method listings (no secrets), creates pending orders with a unique `KLX-` reference, dispatches
  to the chosen provider, applies verified outcomes, records pending/failed/expired/refunded
  transitions, handles Pochi submissions (screenshots stored through the existing encrypted
  document store) and serves Super Admin settings/credential/transaction/report queries.
  Webhooks (`payments/paystack/webhook`, `payments/paypal/webhook`) are CSRF-exempt, read the raw
  request body captured in `main.ts`, verify provider authenticity (HMAC-SHA512 and the PayPal
  verify-webhook-signature API) and re-verify the transaction server-side before activation.
- **Super Admin API** (`payments/payments-admin.controller.ts`, `admin/payments/*`) is guarded by
  `SessionGuard` + `RolesGuard` with `@Roles('SUPER_ADMIN')`. It enforces the exactly-one-primary
  invariant, keeps credentials write-only (AES-256-GCM blobs in
  `PaymentProviderConfig.credentialsEncrypted`, decryptable only in-server), never deletes
  historical transactions when providers are toggled, and exposes filtered transactions,
  failures, reports, manual approve/reject and refunds.

### Schema changes (additive only)
`database/schema.prisma`:
- `PaymentProvider` gains `PAYPAL`, `POCHI`, `EQUITY` (legacy `MPESA`/`MANUAL`/`STRIPE` labels retained).
- `PaymentStatus` gains `EXPIRED`.
- `Payment` gains `reference` (unique customer-facing reference), `mode`, `verifiedAmountKes`,
  `verifiedCurrency`, `customerSubmittedRef`, `screenshotKey`, `receiptUrl`, `refundStatus`,
  `refundedAt`, `reviewedBy`, `reviewedAt`, `reviewNote`, `processedAt` (idempotency claim),
  `failureReason`, plus `@@index([provider, status])` and `@@index([createdAt])`.
  Existing columns (including `providerRef` unique and `webhookPayload`) are unchanged; history
  is never dropped or mutated destructively.
- New `PaymentSettings` singleton (primary provider, test mode, Pochi instructions, Equity paybill).
- New `PaymentProviderConfig` (per-provider enabled/mode, encrypted credentials blob,
  `liveConfiguredAt`, `updatedBy`).

Handwritten migrations (generated locally, never applied to any production database):
- `database/migrations/20270202000000_payments_provider_enum/` — enum `ADD VALUE` statements only,
  kept in their own migration because PostgreSQL cannot use new enum values in the same transaction.
- `database/migrations/20270202000001_payments_provider_architecture/` — additive `ADD COLUMN`
  statements (with a backfill for the `reference` column), the two new tables and their indexes.

Provider secrets live only in server-side environment variables or the encrypted
`PaymentProviderConfig.credentialsEncrypted` blob; `.env.example` carries empty placeholders only
(both possible Paystack merchant accounts, the recovered Ellines Group account or a new KejaLens
account, are supported purely through configuration).

## CI pipeline

`.github/workflows/ci.yml` runs on every push and PR to `main` and `milestone/*`:

1. Checkout + Node 20 + npm cache
2. `npm ci`
3. `npx prisma generate`
4. `npm run build` (web + API)
5. `npm run lint`
6. `npm run type-check`
7. `npm test` (Jest for API, Vitest for web)

GitHub Actions services provide live PostgreSQL 16 + PostGIS and Meilisearch for integration tests.

---

## Stage 1 exclusions

No rent/deposit collection, purchase-money handling, client-money custody, property management, negotiation, conveyancing or representation as an estate agent. Keep these disabled until Kenyan legal and licensing review is complete.

---

## Modules to implement in Milestone 1+

1. Identity and access: registration, login, sessions, password reset, roles
2. Advertiser profiles: private landlord, agent, agency, developer
3. Listings: draft → review → publish → pause → archive lifecycle
4. Media: upload authorisation, validation, ordering, moderation
5. Discovery: filters, pagination, location search
6. Enquiries: seeker-to-advertiser contact
7. Saved items and saved searches
8. Admin: moderation queue, audit history
9. Notifications: provider-neutral interfaces (vendors unselected)

---

## Trust model

Verification is a set of explicit checks with actor, timestamp, evidence reference, outcome and scope. No generic "verified property" badge is ever shown — badges describe exactly what was checked and do not imply title or ownership assurance.
