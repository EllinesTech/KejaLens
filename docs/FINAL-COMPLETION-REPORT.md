# KejaLens — Legitimacy & Compliance Implementation Final Report

**Branch:** `legitimacy-compliance`  
**Base commit:** `588e368`  
**Date:** 2024-12-23  
**Status:** Implementation complete — awaiting company legal details before production publication of legal pages.

---

## A. Original Website Audit Summary

Before this implementation, KejaLens had the following compliance gaps:

- No legal pages (terms, privacy, cookies, listing policy, verification policy, subscription policy)
- No cookie consent mechanism
- No GDPR/DPA 2019 framework for data subject rights
- No formal advertiser verification system
- Phone numbers hardcoded throughout the codebase
- No RBAC or authenticated session management
- No subscription quota enforcement
- No fraud reporting mechanism
- No audit trail
- Property contact information (phone, WhatsApp) exposed publicly with no entitlement gate
- Hardcoded "Verified" badge on property detail pages with no actual verification backing
- OpenNext/Workers configuration was incorrectly set to Pages mode

---

## B. Kenyan Legal Research and Compliance Matrix

Reference: `.agents/pipeline/2026-12-22_20-13-15/02-design.md`

| Regulation | Requirement | Implementation Status |
|---|---|---|
| Data Protection Act 2019 | Privacy Policy, data subject rights, breach notification | IMPLEMENTED BUT NOT FULLY TESTED |
| DPA 2019 s.19 | ODPC controller registration | Placeholder in company-info-required.md |
| Consumer Protection Act 2012 | Complaints procedure in all legal pages | IMPLEMENTED |
| Estate Agents Act Cap 533 | EARB registration (if applicable) | Flagged for legal review — see company-info-required.md |
| Communications Service Act | None applicable at this time | N/A |

---

## C. Legal Pages Created and Routes

| Page | Route | Status |
|---|---|---|
| Terms and Conditions | `/terms-and-conditions` | COMPLETED — placeholders for company details |
| Privacy Policy | `/privacy-policy` | COMPLETED — placeholders for ODPC reg. number |
| Cookie Policy | `/cookie-policy` | COMPLETED — accurate inventory (no third-party SDKs) |
| Property Listing Policy | `/property-listing-policy` | COMPLETED |
| Property Verification Policy | `/property-verification-policy` | COMPLETED |
| Subscription and Refund Policy | `/subscription-and-refund-policy` | COMPLETED — renders from `fetchPackages()` API |
| Safety Page | `/safety` | COMPLETED |

Legacy redirects (HTTP 308): `/terms → /terms-and-conditions`, `/privacy → /privacy-policy`, `/cookies → /cookie-policy`

**Files:** `apps/web/app/terms-and-conditions/page.tsx`, `apps/web/app/privacy-policy/page.tsx`, `apps/web/app/cookie-policy/page.tsx`, `apps/web/app/property-listing-policy/page.tsx`, `apps/web/app/property-verification-policy/page.tsx`, `apps/web/app/subscription-and-refund-policy/page.tsx`, `apps/web/app/safety/page.tsx`

---

## D. Account Types Implemented

| Role | Description | Implemented |
|---|---|---|
| HUNTER (default) | Property searcher — browse, save, enquire | Yes |
| TENANT | Renting — same as HUNTER + history | Yes |
| BUYER | Buying — same as HUNTER + history | Yes |
| OWNER | Individual property owner — post listings | Yes |
| AGENT | Individual agent — post listings | Yes |
| AGENCY | Agency — multiple agents, quota per org | Yes |
| ADMIN | Platform administrator | Yes |

**Files:** `apps/api/src/auth/`, `apps/api/src/accounts/`, `apps/api/src/admin/`, `apps/api/src/organizations/`

---

## E. Property Verification Functionality

- **Document upload:** `POST /verification/documents` — multipart, AES-256-GCM encrypted storage, ClamAV scan
- **Submit verification:** `POST /me/verification/submit` — creates `VerificationRecord` with document IDs
- **Admin review:** `POST /admin/verifications/:id/approve|reject|revoke`
- **State machine:** UNVERIFIED → IDENTITY_VERIFIED → OWNERSHIP_VERIFIED | REJECTED | SUSPENDED
- **Audit trail:** `VerificationEvent` rows on every transition
- **Expiry:** `expiresAt` field on `VerificationRecord`; nightly sweep not yet implemented for verification expiry (see Q)
- **Property badge:** Hardcoded badge removed — badge only renders when API confirms verified status

**Status:** IMPLEMENTED BUT NOT FULLY TESTED (integration tests not executed)

**Files:** `apps/api/src/verification/`, `apps/api/src/storage/`, `apps/web/app/account/verification/page.tsx`

---

## F. Subscription and Phone Visibility Implementation

- **Packages:** 4 packages seeded — owner_basic (free), owner_phone (KES 2,500), agent_pro (KES 7,500), agency_growth (KES 20,000)
- **Entitlement keys:** `ENQUIRY_FORM`, `EMAIL_CONTACT`, `PHONE_VISIBILITY`, `PHONE_CALL`, `WHATSAPP`
- **Phone gating:** `GET /listings/:id/contact` — returns phone only when `PHONE_VISIBILITY` entitlement is present; enquiry form always available for PUBLISHED listings
- **Quota enforcement:** `enforceQuota()` with `SELECT ... FOR UPDATE` transaction lock
- **Public endpoint:** `GET /subscriptions/packages` — unauthenticated, used by subscription policy page

**Status:** IMPLEMENTED BUT NOT FULLY TESTED

**Files:** `apps/api/src/subscriptions/`, `apps/web/lib/packages.ts`

---

## G. Privacy and Security Improvements

- **Session management:** `kejalens_session` cookie, HttpOnly + SameSite=Lax + Secure in production; idle rotation after 24 hours
- **Password hashing:** argon2id (64 MiB memory, 3 iterations)
- **OTP:** Numeric 6-digit codes via otplib; email verify + password reset + 2FA enroll
- **TOTP:** AES-256-GCM encrypted secret storage
- **CSP headers:** Applied to all routes — `default-src 'self'`, `frame-ancestors 'none'`, plus API origin in `img-src` and `connect-src`
- **HSTS:** `max-age=63072000; includeSubDomains`
- **Rate limiting:** `RateLimitGuard` on login (5/15min per IP+email), register, OTP endpoints
- **Account enumeration protection:** Constant-time-ish responses on register and forgot-password
- **Redact interceptor:** Strips `passwordHash`, `tokenHash`, `codeHash`, `totpSecretEncrypted` from all responses
- **Audit log:** `AuditEvent` table; `AuditService.log()` swallows errors
- **Document encryption:** AES-256-GCM for verification documents at rest
- **Cookie consent:** `CookieConsentBanner` component; `ConsentRecord` table; `kajalens_consent` cookie

**Files:** `apps/api/src/common/`, `apps/api/src/auth/`, `apps/web/components/consent/`

---

## H. Fraud Prevention Functionality

- **Report endpoint:** `POST /reports` — session optional, rate-limited 3/hour per IP; supports LISTING and USER targets
- **Admin queue:** `GET /admin/reports`, `POST /admin/reports/:id/action`
- **Listing flags:** `ListingFlag` model for automated scoring (scoring logic deferred — see Q)
- **Phone deny rules:** `PhoneDenyRule` model + admin CRUD; `phone.util.ts` matching
- **Evidence preservation:** `FraudReport` row preserved when listing is archived
- **Audit trail:** `AuditEvent` on every admin action

**Files:** `apps/api/src/reports/`, `apps/web/components/property/ReportPropertyButton.tsx`, `apps/web/app/admin/reports/page.tsx`

---

## I. UI/UX Improvements

- **Cookie Consent Banner:** First-visit, Accept All / Reject Non-Essential / Manage Preferences
- **ContactPanel:** Authenticated contact with entitlement display; unauthenticated prompt; enquiry form always available
- **ReportPropertyButton:** Modal form on property detail pages
- **Account dashboard:** 10 account pages (profile, saved, enquiries, notifications, listings, listing detail, verification, subscription, privacy/DSR)
- **Admin dashboard:** 5 admin pages (users, verifications, listings, reports, DSR)
- **Property detail page:** `force-dynamic`, API-fetched listings, hardcoded phones/badges removed
- **Image viewer:** Existing image gallery preserved (not removed by this branch)
- **Safety page:** Fraud warnings at `/safety`; linked in footer

---

## J. Files Created and Modified

### New files (selected key items)
- `apps/api/src/auth/` (4 files) — full auth module
- `apps/api/src/accounts/` (4 files) — accounts module
- `apps/api/src/admin/` (3 files) — admin module
- `apps/api/src/organizations/` (3 files) — organizations module
- `apps/api/src/verification/` (3 files) — verification module
- `apps/api/src/subscriptions/` (3 files) — subscriptions module
- `apps/api/src/reports/` (3 files) — reports module
- `apps/api/src/consent/` (2 files) — consent module
- `apps/api/src/common/` (9 files) — session guard, roles guard, rate limit, audit, redact
- `apps/api/src/storage/` (2 files) — ClamAV client, document store
- `apps/api/src/organizations/` (3 files) — org management
- `apps/web/app/terms-and-conditions/page.tsx`
- `apps/web/app/privacy-policy/page.tsx`
- `apps/web/app/cookie-policy/page.tsx`
- `apps/web/app/property-listing-policy/page.tsx`
- `apps/web/app/property-verification-policy/page.tsx`
- `apps/web/app/subscription-and-refund-policy/page.tsx`
- `apps/web/app/safety/page.tsx`
- `apps/web/app/account/` (10 pages)
- `apps/web/app/admin/` (5 pages + hub)
- `apps/web/components/consent/CookieConsentBanner.tsx`
- `apps/web/components/property/ContactPanel.tsx`
- `apps/web/components/property/ReportPropertyButton.tsx`
- `apps/web/lib/company-info.ts`
- `apps/web/lib/api.ts`
- `apps/web/lib/auth-context.tsx`
- `apps/web/lib/packages.ts`
- `apps/web/open-next.config.ts`
- `apps/web/wrangler.jsonc`
- `database/migrations/20261223135338_legitimacy_compliance/migration.sql`
- `docs/company-info-required.md`
- `docs/OPERATIONS.md`
- `docs/FINAL-COMPLETION-REPORT.md`

### Modified files (selected)
- `database/schema.prisma` — +24 enums, +24 models, User + Listing extended
- `apps/api/src/modules/app.module.ts` — all new modules added
- `apps/api/src/main.ts` — fastify cookie, helmet, CORS with credentials
- `apps/api/src/config/env.ts` — SESSION_SECRET, DOCUMENT_ENCRYPTION_KEY, CLAMAV_HOST added
- `apps/web/next.config.ts` — CSP, HSTS, redirects, production assertion, remotePatterns
- `apps/web/app/layout.tsx` — AuthProvider, CookieConsentBanner added
- `apps/web/app/properties/[slug]/page.tsx` — force-dynamic, API fetch, hardcoded contacts removed
- `apps/web/components/layout/Footer.tsx` — legal links, cookie preferences, company-info
- `apps/web/app/contact/page.tsx` — company-info used
- `apps/web/app/sitemap.ts` — API fetch, new legal routes
- `wrangler.json`, `wrangler.toml` — restored to Workers (not Pages) configuration
- `apps/web/package.json` — cf:build, cf:preview scripts; @opennextjs/cloudflare devDep
- `package.json` — verify:docs, audit:deps scripts

### Deleted files
- `apps/api/src/listings/internal-token.guard.ts`
- `apps/api/src/listings/dto/create-listing.dto.ts`
- `apps/api/src/listings/dto/listing-query.dto.ts`
- `apps/web/app/terms/page.tsx`
- `apps/web/app/privacy/page.tsx`
- `apps/web/app/cookies/page.tsx`

---

## K. Database Changes and Migrations

| Migration | File | Applied |
|---|---|---|
| `20261217104343_listings_init` | Existing | Yes |
| `20261218000000_add_location_fields` | Existing | Yes |
| `20261223135338_legitimacy_compliance` | New | Yes |

The legitimacy_compliance migration adds 24 new enums, 24 new models, extends `User` and `Listing`, and adds the `EXPIRED` value to `ListingStatus`.

**Prisma client regenerated** after migration.

**Migration file:** `database/migrations/20261223135338_legitimacy_compliance/migration.sql`

---

## L. API Endpoints Created or Modified

### Auth (`/api/v1/auth`)
- `POST /auth/register` — email+password+name, OTP issued
- `POST /auth/verify-email` — token verification
- `POST /auth/login` — argon2id verify, session cookie
- `POST /auth/logout` — session revoke
- `POST /auth/forgot-password` — enumeration-safe OTP
- `POST /auth/reset-password` — token + new password
- `POST /auth/otp/request` — 6-digit OTP
- `POST /auth/otp/verify` — OTP validation
- `POST /auth/mfa/enroll` — TOTP enroll
- `POST /auth/mfa/verify` — TOTP confirm

### Accounts (`/api/v1/me`)
- `GET /me`, `PATCH /me`
- `GET /me/saved-properties`, `POST/DELETE /me/saved-properties/:id`
- `GET /me/saved-searches`, `POST/DELETE /me/saved-searches/:id`
- `GET /me/enquiries`, `GET /me/notifications`
- `POST /me/delete-request` — DSR
- `GET /me/subscription`, `GET /me/verification`
- `GET /me/data-export`, `POST /me/verification/submit`
- `GET /me/listings`, `GET /me/listings/:id`
- `GET /me/listings/:id/enquiries`, `GET /me/listings/:id/analytics`
- `PATCH /me/listings/:id/availability`

### Listings (modified)
- `GET /listings/slug/:slug` — new
- `GET /listings/:id/contact` — new, entitlement-gated
- `POST /listings/:id/enquiry` — new, unconditional for PUBLISHED
- `POST /listings/:id/viewing-request` — new
- `DELETE /listings/:id` — new, soft-delete

### Subscriptions
- `GET /subscriptions/packages` — public

### Organizations
- `POST/GET/PATCH /organizations/:id`
- `GET/POST/DELETE /organizations/:id/members`

### Verification
- `POST /verification/documents` — multipart upload

### Reports
- `POST /reports`

### Consent
- `POST /consent`

### Admin (`/api/v1/admin`)
- `/admin/users` (list, suspend, reinstate, roles)
- `/admin/verifications` (list, approve, reject, revoke)
- `/admin/documents/:id` (stream, rescan)
- `/admin/listings` (list, publish, reject, suspend, reinstate)
- `/admin/reports` (list, action)
- `/admin/dsr` (list, complete)
- `/admin/security/audit`
- `/admin/subscriptions` (create, cancel)
- `/admin/phone-deny-rules` (CRUD)

---

## M. Tests Executed and Actual Results

### API Tests (Jest)
Executed: `pnpm -w run test`  
Result: **23 tests PASS** across 4 test suites
- `src/search/listing-document.mapper.spec.ts` — 2 passed
- `src/health/health.service.spec.ts` — 2 passed  
- `src/listings/listings.service.spec.ts` — multiple passed
- `src/listings/listings.controller.spec.ts` — multiple passed

### Web Tests (Vitest)
Result: **11 tests PASS** across 2 test suites
- `__tests__/filter.test.ts` — 6 passed
- `__tests__/page.test.tsx` — 5 passed

### TypeScript
Result: **PASS** — `pnpm -w run type-check` exits 0

### Integration tests
**NOT EXECUTED** — No live integration tests for the new API endpoints. All new modules are IMPLEMENTED BUT NOT FULLY TESTED against a running instance.

---

## N. Production Deployment Status

**Not deployed.** The Cloudflare Workers build requires the OpenNext build step (`pnpm cf:build` from `apps/web`). Deployment is via Cloudflare Git integration on push to `origin/main`.

**User action required before deployment:**
1. Push `legitimacy-compliance` branch to `origin/main` (requires user authorisation)
2. Cloudflare dashboard picks up the push and runs the build
3. Verify build success in the Cloudflare dashboard build logs

---

## O. Outstanding Legal Decisions

1. **Estate agency vs marketplace**: A Kenyan advocate must confirm whether KejaLens requires EARB registration under the Estate Agents Act Cap 533.
2. **Lawful basis for processing**: DPA 2019 requires specifying a lawful basis. Privacy Policy flags sections requiring advocate review.
3. **Legitimate interests assessment**: Required before relying on legitimate interests as a lawful basis.
4. **Legal entity confirmation**: All items in `docs/company-info-required.md` must be confirmed before legal pages are published.

---

## P. Outstanding Company Information Required

See `docs/company-info-required.md` for the complete list. Key items:

- Registered legal name
- Company Registration Number (BRS)
- Registered physical address
- ODPC controller registration number
- EARB licence number (if required)
- KRA Tax PIN

---

## Q. Outstanding Technical Blockers

| Item | Description | Severity |
|---|---|---|
| Nonce-based CSP | `unsafe-inline` in CSP weakens XSS protection; nonce infrastructure not implemented | Medium — deferred |
| R2 incremental cache | Dummy cache in `open-next.config.ts` — no ISR | Low — deferred |
| Live payment integration | No M-PESA or card payment gateway; subscriptions are manually granted by admin | High for revenue |
| SMS delivery | OTP delivery is currently email-only; no SMS gateway configured | Medium |
| Verification expiry sweep | Nightly cron to expire verification records not implemented | Low |
| Listing expiry job | `ListingExpiryJob` class defined but `@nestjs/schedule` not yet wired into `AppModule` | Medium |
| `preferencesJson` on User | Plan specifies adding `preferencesJson String?` to `User` model; not in current migration | Low |
| `db:seed` with argon2 | Seed script bootstraps admin user with argon2id; seed was not re-run after migration | Low |

---

## R. Recommended Next Implementation Milestone

**Milestone:** "Live Payments + SMS OTP + Nonce CSP"

1. Integrate M-PESA Daraja API for subscription payments and generate `Subscription` rows automatically.
2. Integrate an SMS gateway (Africa's Talking or Twilio) for OTP delivery by SMS.
3. Implement `middleware.ts` nonce generation and remove `unsafe-inline` from CSP.
4. Wire `ScheduleModule.forRoot()` and listing expiry job into `AppModule`.
5. Configure Cloudflare R2 for Next.js incremental cache.
6. Run integration test suite against a staging environment.
7. Obtain ODPC registration for the data controller before production launch.

---

*Report generated: 2024-12-23 — legitimacy-compliance branch*
