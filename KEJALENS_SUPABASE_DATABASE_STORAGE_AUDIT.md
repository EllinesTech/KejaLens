# KEJALENS — SUPABASE DATABASE & STORAGE STATUS AUDIT

**Date:** 2026-12-27  
**Branch:** `main` (HEAD = `6fa498b`, identical to `origin/main`)  
**Auditor:** Automated investigation agent (read-only)

---

## EXECUTIVE SUMMARY

The KejaLens database and storage implementation is **substantially complete and fully committed to `origin/main`**.

- The Prisma schema is comprehensive (50+ models, full migration history). Schema validates without errors.
- Cloudflare R2 is the sole object store for property images, with a complete upload/presign/confirm/delete flow committed to main.
- **Private verification documents are NOT stored in R2**. They are written to a local encrypted filesystem path (`/var/kejalens/documents` via AES-256-GCM) — this is an architectural gap that will cause failures on any stateless host (Fly.io, Cloud Run, etc.).
- Payment screenshots use the same local document store — same gap.
- Google Drive backup (committed `b1493e0`) covers database dumps, R2 media, and private docs.
- All 177 API tests pass. All 107 web tests pass. TypeScript check passes. Build produces 1142 static pages.
- Lint fails on 3 warnings in web (`--max-warnings 0`) — not blocking but requires fixing before Cloudflare CI.
- `DATABASE_URL` in `.env.development` points to `localhost:5432` (local Docker Postgres, not Supabase). No Supabase SDK or Supabase-specific libraries are used anywhere in the codebase; "Supabase" appears only as the intended **production PostgreSQL host** (the managed Postgres product), accessed via standard `postgresql://` connection string through Prisma.
- The API host `api.kejalens.ellines.co.ke` is documented as **UNVERIFIED** in `docs/OPERATIONS.md` — the API has never been confirmed running in production.

---

## 1. CURRENT DATABASE ARCHITECTURE

### Provider
PostgreSQL 16 + PostGIS 3.4 accessed via **Prisma ORM v6**.  
Local development: Docker (`postgis/postgis:16-3.4` image, `docker-compose.yml`).  
Intended production host: Supabase-managed PostgreSQL (Frankfurt region), accessed via `DATABASE_URL` env var — no Supabase SDK, no Supabase Auth, no Supabase Storage. The connection is a plain `postgresql://` string consumed by `PrismaClient`.

### Connection setup
`apps/api/src/database/prisma.service.ts` — `PrismaService extends PrismaClient` with `$connect()` on `onModuleInit` and `$disconnect()` on `onModuleDestroy`. No connection pooler (PgBouncer/Prisma Accelerate) is configured. For Supabase's connection pooler, `DATABASE_URL` should use the pooler port (6543 transaction mode) rather than the direct port (5432) in production.

### Schema location
`database/schema.prisma` (single Prisma schema for the full monorepo).

### Key models (50 models total)
| Model | Purpose |
|-------|---------|
| `User` | Account, auth state, verification status, roles |
| `Session` | JWT/cookie sessions with rotation, revocation, absolute expiry |
| `OtpCode` | Email/phone/MFA codes |
| `Listing` | Property listings with PostGIS `geography(Point,4326)` column |
| `ListingImage` | Media records (PHOTO/VIDEO/FLOOR_PLAN/DOCUMENT) with `storageKey` FK to R2 |
| `VerificationDocument` | Private KYC docs — `storageKey` points to local filesystem |
| `VerificationRecord` / `VerificationEvent` | Verification workflow |
| `Subscription` / `SubscriptionPackage` | Subscription tiers |
| `Payment` / `PaymentSettings` / `PaymentProviderConfig` | Payment architecture |
| `Enquiry` / `EnquiryMessage` | Property enquiries |
| `Conversation` / `Message` / `ConversationParticipant` | Communication system |
| `BackupRun` / `BackupManifest` / `BackupFileRecord` | Backup tracking |
| `AuditEvent` | Full audit trail |
| `Organization` / `OrgMember` | Agency/developer organisations |
| `SavedProperty` / `SavedSearch` | User saves |
| `Location` | Hierarchical location tree |
| `RateLimitCounter` | DB-backed rate limiting |

### Auth and sessions
Custom session system (not Supabase Auth). `Session` rows store hashed tokens, IP hash, user-agent, rotation timestamps. `SessionGuard` validates on every protected request. No third-party auth SDK.

### Indexes and constraints
Spatial: `geography(Point,4326)` column on `Listing` with GIST index (migration `20261223140002_listing_location_gist_index`). Key query indexes: `[status, category, county]` on `Listing`, `[userId, status]` on `Subscription`, `[provider, status]` and `[createdAt]` on `Payment`, `[conversationId]` on `Message` and `ConversationParticipant`.

---

## 2. CURRENT STORAGE ARCHITECTURE

KejaLens uses **two separate storage systems** with distinct and non-overlapping responsibilities:

### Storage Provider 1: Cloudflare R2
**File:** `apps/api/src/storage/r2.service.ts`  
**Uses:** AWS SDK S3-compatible client (`@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`)

| Responsibility | Endpoint/Method |
|---------------|-----------------|
| Property listing images (PHOTO) | `POST /listings/media/presign` → client uploads directly to R2 → `POST /listings/media/confirm` |
| Property videos (VIDEO type supported in schema) | Same presign/confirm flow |
| Public image retrieval | `R2_PUBLIC_BASE_URL/{storageKey}` — requires public bucket |
| Signed private retrieval | `getSignedUrl()` / `getPresignedGetUrl()` (15 min default TTL) |
| Image deletion | `deleteFile(storageKey)` — called on account deletion |
| Presigned PUT for uploads | `getPresignedPutUrl()` — 10 min TTL |
| Object existence check | `objectExists()` — HEAD request; used to verify upload before DB record creation |

**Allowed types in R2:** `image/jpeg`, `image/png`, `image/webp`, `application/pdf`  
**Size limits:** Images 10 MB, documents 50 MB  
**Bucket name env var:** `R2_BUCKET_NAME` (default `kejalens-media`)

### Storage Provider 2: Local Encrypted Filesystem (`document-store.ts`)
**File:** `apps/api/src/storage/document-store.ts`  
**Storage path:** `DOCUMENT_STORAGE_PATH` env var (default `/var/kejalens/documents`)  
**Encryption:** AES-256-GCM with `DOCUMENT_ENCRYPTION_KEY` (64-char hex). IV + auth tag prepended to ciphertext.

| Responsibility | Called from |
|---------------|------------|
| Verification documents (National ID, passport, title deed, EARB cert, etc.) | `verification.service.ts` → `writeDocument()` |
| Payment screenshots (Pochi la Biashara manual submissions) | `payments.service.ts` → `writeDocument()` |
| Private doc retrieval for admin review | `admin.service.ts` → `readDocument()` |
| Private doc backup to Google Drive | `backup.service.ts` → `readDocument()` |

⚠️ **This is a critical architectural gap.** The local filesystem store is incompatible with any stateless or ephemeral host. On Fly.io (the recommended host per `architecture-recommendation.md`), `/var/` outside of persistent volumes is ephemeral. Documents written without a volume mount will be lost on container restart. Even with a volume, multi-instance deployments would have split storage.

**No Supabase Storage is used anywhere in the codebase.** The term "Supabase" refers exclusively to the Supabase-managed PostgreSQL product.

---

## 3. SUPABASE INTEGRATION STATUS

| Component | Status | Notes |
|-----------|--------|-------|
| Supabase PostgreSQL (via Prisma) | **REQUIRES PRODUCTION CONFIGURATION** | Schema and migrations exist. `DATABASE_URL` must point to the Supabase project connection string in production. No production `DATABASE_URL` is committed (correct — it's a secret). |
| Supabase Auth | **NOT IMPLEMENTED** | Custom session system is used instead. No `@supabase/supabase-js` dependency anywhere. |
| Supabase Storage | **NOT IMPLEMENTED** | Cloudflare R2 handles object storage for media. |
| Supabase Realtime | **NOT IMPLEMENTED** | WebSocket/SSE for real-time messaging not implemented. |
| Connection pooling | **REQUIRES PRODUCTION CONFIGURATION** | No PgBouncer/Prisma Accelerate configured. For Supabase, the pooler URL (port 6543, transaction mode) is recommended for serverless/edge deployments. |

---

## 4. R2 INTEGRATION STATUS

| Component | Status | Notes |
|-----------|--------|-------|
| R2 service class | **VERIFIED ON MAIN** | `apps/api/src/storage/r2.service.ts` — full implementation, committed. |
| Presigned PUT for browser upload | **VERIFIED ON MAIN** | `POST /listings/media/presign` endpoint wired in `listings.controller.ts`. |
| Upload confirmation | **VERIFIED ON MAIN** | `POST /listings/media/confirm` — calls `r2.objectExists()` before writing `ListingImage` record. |
| Public URL generation | **VERIFIED ON MAIN** | `getPublicUrl()` — uses `R2_PUBLIC_BASE_URL`. |
| Signed URL for private access | **VERIFIED ON MAIN** | `getSignedUrl()` / `getPresignedGetUrl()` — 1 hour / 15 min TTL variants. |
| Image deletion | **VERIFIED ON MAIN** | Called on account deletion (`accounts.service.ts`). **Not called on listing soft-delete** (see §11). |
| File type validation | **VERIFIED ON MAIN** | MIME allowlist + 10 MB / 50 MB limits in `r2.service.ts`. |
| Virus scanning for R2 uploads | **NOT IMPLEMENTED** | ClamAV scan only wired for direct-upload verification documents, not for R2 media uploads. |
| R2 credentials | **REQUIRES PRODUCTION CONFIGURATION** | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_BASE_URL` — all empty in `.env.example`; must be set in production. |

---

## 5. PROPERTY UPLOAD AND RETRIEVAL FLOW (TRACED)

### Upload path (fully committed)
1. Authenticated user POSTs to `POST /api/v1/listings/media/presign` with `{ listingId, filename, mimeType }`.
2. Controller (`listings.controller.ts:presignMedia`) verifies `listing.advertiserId === req.user.userId`.
3. Calls `r2.getPresignedPutUrl(storageKey, mimeType, 600)` — returns a 10-minute presigned PUT URL.
4. Client uploads the file directly to R2 from the browser.
5. Client POSTs to `POST /api/v1/listings/media/confirm` with `{ listingId, storageKey, mimeType, sizeBytes, width, height, sortOrder }`.
6. Controller calls `r2.objectExists(storageKey)` — 400 if not found.
7. `prisma.listingImage.create(...)` writes the DB record. `urlOrPath` is left null; only `storageKey` is stored.

### Retrieval path (partially complete)
- In `toSearchListingHit()`: `coverUrl = cover?.urlOrPath ?? cover?.storageKey ?? FALLBACK_COVER_IMAGE`
- If `urlOrPath` is null (all uploaded images) and `storageKey` is a raw R2 key (e.g. `listings/abc123.jpg`), the frontend receives the raw key, not a URL.
- The `next.config.ts` whitelist includes `**.r2.dev` and `media.kejalens.co.ke`, but to serve these the `storageKey` must be prefixed with `R2_PUBLIC_BASE_URL`.
- **Gap:** No code populates `urlOrPath` with a full public URL, and the API's `toSearchListingHit` does not call `r2.getPublicUrl(storageKey)`. The fallback image (`/images/properties/modern-house.jpg`) is used unless `urlOrPath` or `storageKey` happens to already be a full URL. For images to display, either: (a) `R2_PUBLIC_BASE_URL` must be prepended at read-time, or (b) full public URLs must be stored in `urlOrPath` at upload-confirm time.

### Deletion path (partially complete)
- `softDelete()` in `listings.service.ts` only sets `status = 'ARCHIVED'` and removes from search index. **R2 objects are not deleted when a listing is soft-deleted.**
- R2 deletion only fires on **account deletion** (`accounts.service.ts`) — it deletes all images for all listings being archived.

---

## 6. PRIVATE DOCUMENT HANDLING

### Storage mechanism
Private verification documents (National ID, passport, title deed, etc.) are stored encrypted on the **local filesystem** via `document-store.ts`:
- AES-256-GCM encryption: 12-byte IV + 16-byte auth tag + ciphertext, stored in `/var/kejalens/documents/{hex-key}`.
- ClamAV scan triggered asynchronously via TCP socket to `CLAMAV_HOST:3310`.
- Document read by admin: `admin.service.ts` calls `readDocument(doc.storageKey)`.

### Journey
1. User POSTs to `POST /api/v1/verification/documents` (multipart) or `POST /api/v1/verification/submit` (JSON + optional storageKey from R2).
2. File validated: magic-byte check, MIME allowlist, 10 MB limit.
3. `writeDocument(buffer, hexKey)` encrypts and writes to filesystem.
4. `VerificationDocument` record created in DB.
5. ClamAV scan triggered asynchronously; `scanStatus` updated to CLEAN/INFECTED/FAILED.
6. Verification officer reviews via admin API — `readDocument(storageKey)` decrypts the file.
7. Document expires (cron at 01:00 UTC daily) — sets `status = 'EXPIRED'`, disables `isVerified` on listings.

### Signed URL for private documents
No signed URL endpoint exists for verification documents. Access is through the admin API only (server-side decryption). This is the correct access pattern for private KYC docs.

### Backup
`backup.service.ts:backupPrivateDocs()` reads each private doc via `readDocument()`, re-encrypts with `BACKUP_ENCRYPTION_KEY`, and uploads to Google Drive `03_Private_Verification/` folder.

### Critical gap
The local filesystem store is incompatible with ephemeral/multi-instance deployments. Documents written to `/var/kejalens/documents` on one container instance are invisible to other instances and are lost on container restart without a persistent volume. This must be resolved before production deployment to any stateless host.

---

## 7. MIGRATION STATUS

### Local migrations (all 16 committed to `origin/main`)
| Migration | Description |
|-----------|-------------|
| `20250101000000_add_terms_consent_fields` | Terms/consent fields on User |
| `20261217104343_listings_init` | Initial schema: User, Listing, PostGIS extension + GIST index |
| `20261218000000_add_location_fields` | Location hierarchy |
| `20261223135338_legitimacy_compliance` | Auth, sessions, OTP, compliance |
| `20261223140000_platform_schema_enums` | All core enums |
| `20261223140001_platform_schema_tables_and_renames` | All core tables: Subscription, Payment, Enquiry, etc. |
| `20261223140002_listing_location_gist_index` | PostGIS GIST index on Listing.location |
| `20261224000000_add_email_verify_token` | Email verification token fields |
| `20270101000000_verification_document_fields` | Extended VerificationDocument fields |
| `20270115000000_payments_stripe_enums` | Stripe/legacy payment enum values |
| `20270201000000_add_ai_consent` | `aiConsent` field on User |
| `20270201000000_add_alttext` | `altText` field on ListingImage |
| `20270202000000_add_backup_metadata` | Backup system tables |
| `20270202000000_payments_provider_enum` | PaymentProvider ADD VALUE (additive only) |
| `20270202000001_payments_provider_architecture` | PaymentSettings, PaymentProviderConfig, Payment columns |
| `20270301000000_add_communication_system` | Conversation, Message, ConversationParticipant, ConversationAssignment |

All 16 migrations are **additive-only** (no DROP TABLE, DROP COLUMN, destructive ALTER). All have been reviewed and assessed safe per migration comments and agent report `4598ad5`.

### On origin/main vs local
Local `main` is **ahead of `origin/main` by zero commits** — `HEAD = 6fa498b = origin/main`. All migrations are on `origin/main`.

### Prisma validate result
```
DATABASE_URL=postgresql://dummy:dummy@localhost:5432/dummy npx prisma validate
→ The schema at database/schema.prisma is valid 🚀
```

### Schema drift risk
The schema has not been applied to the production Supabase database (no production migration run is documented). Whether the production database is up to date is **unverifiable from local** without a live connection.

---

## 8. TEST RESULTS (ACTUAL OUTPUT)

### API tests
```
npx jest --passWithNoTests (apps/api/)
Test Suites: 19 passed, 19 total
Tests:       177 passed, 177 total
Time:        70.838 s
```
All 19 suites pass including: backup service, communication services, listings (controller + service), payments (service + admin controller), auth, security, search mapper.

One non-fatal warning: `A worker process has failed to exit gracefully` — caused by open handles in timers (setImmediate calls in services), not a test failure.

### Web tests
```
npm test (apps/web/)
Test Files:  11 passed (11)
Tests:       107 passed (107)
Duration:    10.56s
```

### Prisma schema validation
```
PASS — The schema at database/schema.prisma is valid 🚀
```

### TypeScript check (web)
```
npx tsc --noEmit → Exit 0 (no errors)
```

### Lint (web)
```
✖ 3 problems (0 errors, 3 warnings)
  - payments-admin-page.test.tsx: 'act' unused, 'paystackSecret' assigned but never used
  - account/subscription/page.tsx: 'Link' defined but never used
ESLint exited 1 (--max-warnings 0 is enforced)
```
**Three lint warnings will block Cloudflare CI.** Fix before next push to avoid a failed build.

### Build (web)
```
npm run build -w @kejalens/web
✓ Compiled successfully in 6.2s
✓ Generating static pages (1142/1142)
Exit 0 — all pages built successfully
```

---

## 9. WHAT IS ON GITHUB MAIN (`origin/main`)

All of the following are on `origin/main` (HEAD = `6fa498b`):

| Component | Commit | Status |
|-----------|--------|--------|
| Full Prisma schema (50 models) | `e1f815aa` | ✅ VERIFIED ON MAIN |
| All 16 migrations | Multiple | ✅ VERIFIED ON MAIN |
| R2 service (`r2.service.ts`) | `5ec68cba` | ✅ VERIFIED ON MAIN |
| ClamAV client (`clamav-client.ts`) | `5ec68cba` | ✅ VERIFIED ON MAIN |
| Local document store (`document-store.ts`) | `5ec68cba` | ✅ VERIFIED ON MAIN |
| Listings media presign/confirm endpoints | `8bb14d17` | ✅ VERIFIED ON MAIN |
| Verification service (tasks 9.1–9.7) | `60b9e129` | ✅ VERIFIED ON MAIN |
| Backup system (Google Drive) | `b1493e0c` | ✅ VERIFIED ON MAIN |
| Communication system (all models + services) | Multiple | ✅ VERIFIED ON MAIN |
| Payment architecture (all providers) | `ab8b613` | ✅ VERIFIED ON MAIN |
| `.env.example` with all env var placeholders | `6fa498b` | ✅ VERIFIED ON MAIN |
| Backup setup documentation | `b1493e0c` | ✅ VERIFIED ON MAIN |

---

## 10. WHAT REMAINS LOCAL / NOT PUSHED

Nothing. `git diff HEAD origin/main` returns empty — `HEAD = origin/main`. There are **no local-only commits** for database or storage.

Branch `feature/ellinea-ai-first` (`556e5ff`) contains only a domain correction to `.env.communication.example` — it has no database or storage changes, and is not merged to main.

---

## 11. OUTSTANDING PRODUCTION CONFIGURATION

The following must be set in production before the system is operational:

| Variable | Purpose | Status |
|----------|---------|--------|
| `DATABASE_URL` | Supabase PostgreSQL connection string | ⚠️ NOT CONFIGURED |
| `SESSION_SECRET` | ≥32-char secret for cookie signing | ⚠️ NOT CONFIGURED |
| `DOCUMENT_ENCRYPTION_KEY` | 64-hex-char AES-256 key | ⚠️ NOT CONFIGURED |
| `R2_ACCOUNT_ID` | Cloudflare account ID | ⚠️ NOT CONFIGURED |
| `R2_ACCESS_KEY_ID` | R2 API token key ID | ⚠️ NOT CONFIGURED |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret | ⚠️ NOT CONFIGURED |
| `R2_BUCKET_NAME` | R2 bucket name (default: `kejalens-media`) | ⚠️ NOT CONFIGURED |
| `R2_PUBLIC_BASE_URL` | Public bucket URL (`https://pub-*.r2.dev` or custom domain) | ⚠️ NOT CONFIGURED |
| `MEILISEARCH_HOST` / `MEILISEARCH_MASTER_KEY` | Search service | ⚠️ NOT CONFIGURED |
| `BACKUP_ENCRYPTION_KEY` | 64-hex-char AES-256 key for backup encryption | ⚠️ NOT CONFIGURED |
| `BACKUP_DRIVE_FOLDER_ID` | Google Drive root folder ID | ⚠️ NOT CONFIGURED |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | GCP service account JSON for Drive | ⚠️ NOT CONFIGURED |
| `CLAMAV_HOST` | ClamAV host (default: `localhost`) | ⚠️ NOT CONFIGURED for production |
| `PAYSTACK_SECRET_KEY` | Paystack test/live secret key | ⚠️ NOT CONFIGURED |
| Prisma migrations applied to Supabase | `npx prisma migrate deploy` on production DB | ⚠️ NOT DONE |

### Deployment host (undecided/unverified)
- `docs/OPERATIONS.md §8.3` explicitly states: "The API target is `https://api.kejalens.ellines.co.ke/api/v1`. This host's runtime availability is **UNVERIFIED**."
- Architecture recommendation (`architecture-recommendation.md`) selects **Fly.io** as the API host, but no Fly.io deployment has been executed.

---

## 12. RECOMMENDED NEXT ACTIONS (ORDERED BY PRIORITY)

### P0 — Fix lint warnings before next push (5 minutes)
The 3 ESLint warnings will cause Cloudflare's CI to fail on the next push. Fix:
1. Remove unused `act` import and unused `paystackSecret` variable from `apps/web/__tests__/payments-admin-page.test.tsx`.
2. Remove unused `Link` import from `apps/web/app/account/subscription/page.tsx`.

### P1 — Resolve the private document storage architecture before production deployment
**Problem:** `document-store.ts` writes to `/var/kejalens/documents` — a local path incompatible with any ephemeral host. Payment screenshots go here too.  
**Options (choose one):**
  a. **R2 (recommended):** Store private docs in R2 under a private path (`verification-docs/{userId}/{uuid}`). Retrieve via pre-signed GET URLs with 15-minute TTL. This aligns the architecture — R2 for all files, DB for metadata. Remove `document-store.ts` and `DOCUMENT_STORAGE_PATH`.  
  b. **Persistent volume on Fly.io:** Attach a Fly.io volume at `/var/kejalens/documents`. Simpler migration, but limits to single-instance and requires volume backup management (the Google Drive backup already handles this if the volume path is stable).  
  c. **Supabase Storage:** Only viable if you decide to use Supabase Storage for private docs alongside R2 for public media — adds a second SDK dependency.

### P2 — Apply migrations to the Supabase production database
Run from the production environment (after setting `DATABASE_URL` to the Supabase connection string):
```bash
npx prisma migrate deploy
```
This applies all 16 migrations in order. Confirm all 16 show `Applied` status.

### P3 — Fix R2 image URL resolution at read-time
In `listings.service.ts:toSearchListingHit()`, the image URL is:
```typescript
const coverUrl = cover?.urlOrPath ?? cover?.storageKey ?? FALLBACK_COVER_IMAGE;
```
`cover.urlOrPath` is null for all uploaded images; `cover.storageKey` is a raw R2 key (e.g. `listings/abc/123.jpg`), not a URL. Options:
  a. At confirm time: store the full public URL in `urlOrPath` (`R2_PUBLIC_BASE_URL + '/' + storageKey`).
  b. At read time: inject `R2Service` into `ListingsService` and call `r2.getPublicUrl(storageKey)` for each image.

### P4 — Wire R2 deletion to listing soft-delete
`softDelete()` currently only archives the listing and removes the search document. Add image deletion:
```typescript
const listing = await this.prisma.listing.findUnique({ where: { id }, include: { images: true } });
for (const image of listing.images) {
  await this.r2.deleteFile(image.storageKey).catch(() => {}); // best-effort
}
```

### P5 — Add ClamAV scanning for R2 image uploads
Currently ClamAV only scans direct-upload verification documents, not R2 media uploads. For the confirm endpoint, add a post-confirm async scan that sets a `scanStatus` field (or deletes the R2 object on infection). Requires adding a scan status field to `ListingImage` or using an audit event.

### P6 — Set `DATABASE_URL` to Supabase pooler URL
For Fly.io + Supabase, use the Supabase connection pooler (port 6543, transaction mode) in `DATABASE_URL`. Direct connections (port 5432) can exhaust the connection limit at scale. Format: `postgresql://postgres.[project-ref]:[password]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres`.

### P7 — Seed BackupConfig rows after migration deploy
Per `docs/backup-setup.md`, the four `BackupConfig` rows must be seeded after migration:
```sql
INSERT INTO "BackupConfig" (id, category, enabled, "cronExpression", "retentionDays", "updatedAt")
VALUES
  (gen_random_uuid(), 'DATABASE',     true, '0 2 * * *', 30, now()),
  (gen_random_uuid(), 'MEDIA',        true, '0 2 * * *', 30, now()),
  (gen_random_uuid(), 'PRIVATE_DOCS', true, '0 2 * * *', 90, now()),
  (gen_random_uuid(), 'CONFIG',       true, '0 2 * * *', 90, now())
ON CONFLICT (category) DO NOTHING;
```

---

## APPENDIX: COMPONENT STATUS TABLE

| Component | Status |
|-----------|--------|
| Prisma schema (all models) | ✅ VERIFIED ON MAIN |
| All 16 migrations | ✅ VERIFIED ON MAIN |
| R2Service (upload/delete/presign/signed-URL) | ✅ VERIFIED ON MAIN |
| Listings media presign/confirm flow | ✅ VERIFIED ON MAIN |
| ClamAV client | ✅ VERIFIED ON MAIN |
| Local encrypted document store | ✅ VERIFIED ON MAIN (but architecturally problematic) |
| Verification document upload (multipart) | ✅ VERIFIED ON MAIN |
| Verification workflow (approve/reject/expiry) | ✅ VERIFIED ON MAIN |
| Backup system (Google Drive) | ✅ VERIFIED ON MAIN |
| Communication system schema + services | ✅ VERIFIED ON MAIN |
| Payment architecture | ✅ VERIFIED ON MAIN |
| R2 image URL resolution at read-time | ⚠️ PARTIALLY IMPLEMENTED — storageKey not prefixed with public base URL |
| R2 deletion on listing soft-delete | ⚠️ PARTIALLY IMPLEMENTED — only fires on account deletion, not listing delete |
| Private docs on R2 (vs local filesystem) | ❌ NOT IMPLEMENTED — local filesystem only |
| ClamAV for R2 media uploads | ❌ NOT IMPLEMENTED — verification docs only |
| Production DATABASE_URL (Supabase) | 🔧 REQUIRES PRODUCTION CONFIGURATION |
| R2 credentials in production | 🔧 REQUIRES PRODUCTION CONFIGURATION |
| Prisma migrate deploy on production DB | 🔧 REQUIRES PRODUCTION CONFIGURATION |
| Connection pooling for Supabase | 🔧 REQUIRES PRODUCTION CONFIGURATION |
| ClamAV in production | 🔧 REQUIRES PRODUCTION CONFIGURATION |
| API host verified running | ❌ UNVERIFIED — `api.kejalens.ellines.co.ke` not confirmed operational |
| Lint warnings (3) | ⚠️ FAILING — will block Cloudflare CI |
