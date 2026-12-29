# KejaLens — Operations Manual

## 1. CSP `unsafe-inline` Residual Risk

**Current state:** The `Content-Security-Policy` header includes `script-src 'self' 'unsafe-inline'` for both the web app and implicitly for the API.

`unsafe-inline` is required because the Next.js App Router injects inline scripts for hydration and the application uses no nonce infrastructure. This weakens XSS protection: an attacker who can inject arbitrary HTML can execute scripts.

**Mitigation path:**
1. Implement `middleware.ts` to generate a per-request nonce and pass it to `next.config.ts` headers via `x-nonce` header.
2. Configure Next.js to use the nonce in its injected scripts (`nonce` prop on `<Script>` components, `experimental.nonce` in `next.config.ts`).
3. Replace `'unsafe-inline'` in CSP with `'nonce-<value>'`.

This is a **deferred follow-on task**. Record it in the project backlog before production launch.

---

## 2. R2-Backed Incremental Cache

**Current state:** `apps/web/open-next.config.ts` uses a dummy incremental cache (`isStub: true`). No R2 binding is configured.

**Impact:** Next.js ISR and data cache are non-functional. All routes serve fresh on every request (effectively no caching).

**Mitigation path:**
1. Create a Cloudflare R2 bucket.
2. Configure `open-next.config.ts` with the R2 binding.
3. Add `R2` binding to `wrangler.json`.
4. Test cache invalidation behaviour.

This is a **deferred follow-on task**. No production impact until ISR routes are added.

---

## 3. ClamAV Signature Freshness

ClamAV uses `freshclam` to update its virus signature database. In production:

1. The `clamav/clamav` Docker image runs `freshclam` as a daemon inside the container.
2. Confirm signature freshness: `docker exec <clamav-container> clamdscan --version` and check the `ClamAV` database date in the output.
3. Signatures must be no more than 7 days old. If older, restart the ClamAV container to trigger a freshclam update.
4. Set up a cron alert if freshclam fails (check container logs: `docker logs <clamav-container>`).

---

## 4. Breach Response Procedure

This procedure applies when a security incident may involve unauthorised access to personal data.

### 4.1 Initial Triage (0–4 hours)

1. **Isolate**: Revoke affected sessions in the `Session` table (`UPDATE "Session" SET "revokedAt" = NOW() WHERE ...`).
2. **Assess scope**: Query `AuditEvent` and `DocumentAccessLog` to determine what data was accessed, by whom, and when.
3. **Preserve evidence**: Dump affected `AuditEvent` rows and application logs to an offline store immediately. Do not modify or delete.
4. **Notify internal team**: Inform the data controller (business owner) within 1 hour of confirmed breach.

### 4.2 ODPC 72-Hour Notification Requirement

Under the Kenya Data Protection Act 2019 Section 43, a data controller must notify the ODPC **within 72 hours** of becoming aware of a personal data breach where the breach is likely to result in a risk to data subjects.

**Notification must include:**
- Nature of the breach (categories and approximate number of data subjects affected).
- Contact details of the Data Protection Officer or other contact point.
- Likely consequences of the breach.
- Measures taken or proposed to address the breach.

**ODPC contact:** odpc.go.ke — use the breach notification form on the ODPC website.

If 72 hours cannot be met, notify as soon as possible and state the reason for the delay.

### 4.3 Data Subject Notification

If the breach is likely to result in **high risk** to data subjects, notify affected individuals directly (by email to their registered address) without undue delay. High risk includes: exposure of financial data, identity documents, passwords, or location data.

### 4.4 Communication Template (Internal)

```
Subject: Security Incident — KejaLens [DATE]

We have identified a potential security incident involving [description].
Affected data: [categories].
Approximate number of data subjects: [N].
Incident detected: [datetime].
Evidence preserved: [location].
Current status: [investigation in progress / contained].

Immediate actions taken:
- [action 1]
- [action 2]

Next steps:
- ODPC notification by [datetime = detected + 72h]
- Data subject notification: [yes / no / under assessment]

Contact: [incident lead name and email]
```

---

## 5. Data Retention Schedule

| Data Type | Retention Period | Action on Expiry |
|---|---|---|
| `User` records (active) | Until deletion request fulfilled | — |
| `User` records (after DELETION DSR completed) | Anonymise within 30 days | `UPDATE "User" SET email='[redacted]', fullName='[redacted]', phone=null, ... SET "anonymizedAt" = NOW()` |
| `Session` rows (expired) | Purge after 30 days past `absoluteExpiresAt` | Scheduled job or manual query |
| `OtpCode` rows (consumed or expired) | Purge after 7 days past `expiresAt` or `consumedAt` | Scheduled job |
| `VerificationDocument` (REJECTED or EXPIRED record) | Delete file from storage and null `storageKey` after 180 days past decision | Manual review + script |
| `AuditEvent` rows | Retain for 2 years from `at` | Archive to cold storage after 2 years |
| `RateLimitCounter` rows | Purge rows older than 1 hour | Automatic (window-based design) |
| Application logs | Retain 90 days (Cloudflare Workers logs rotate automatically) | — |

---

## 6. Fast-Forward / Merge Policy

The `legitimacy-compliance` branch may be fast-forwarded to `main` only when all of the following are true:

1. `pnpm -w run type-check` exits 0 on a clean tree.
2. `pnpm -w run test` exits 0 with all tests passing.
3. The `main` checkout is clean at all paths the branch touches (no unmerged changes).
4. The company information items in `docs/company-info-required.md` have been confirmed if deploying to production.

Do not push to `origin/main` without user (business owner) authorisation.

---

## 7. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection URL |
| `MEILISEARCH_HOST` | Yes | Meilisearch instance URL |
| `MEILISEARCH_MASTER_KEY` | Yes | Meilisearch master key |
| `WEB_ORIGIN` | Yes (prod) | Frontend origin for CORS (`https://kejalens.ellines.co.ke`) |
| `SESSION_SECRET` | Yes | ≥32-char secret for cookie signing |
| `DOCUMENT_ENCRYPTION_KEY` | Yes | 64-hex-char (32-byte) AES-256 key for document encryption |
| `CLAMAV_HOST` | No | ClamAV host, default `localhost` |
| `ADMIN_BOOTSTRAP_EMAIL` | No | Admin seed email (used only by `db:seed`) |
| `ADMIN_BOOTSTRAP_PASSWORD` | No | Admin seed password (used only by `db:seed`) |
| `NEXT_PUBLIC_API_URL` | Yes | API base URL for the frontend |
---
## 8. Canonical Domain, www Redirect (Not Enabled), and API Host Status
### 8.1 Canonical public site domain
`https://kejalens.ellines.co.ke` is the sole canonical public site domain. Canonical URLs,
`sitemap.xml`, `robots.txt`, Open Graph URLs and JSON-LD structured data all derive from
`apps/web/lib/site.ts` (`SITE_URL`). Do not reintroduce `www.kejalens.ellines.co.ke`,
`kejalens.com` or `www.kejalens.co.ke` references; `apps/web/__tests__/seo-domain.test.ts`
guards this.
### 8.2 www → canonical redirect (documentation only — NOT enabled)
A redirect from `www.kejalens.ellines.co.ke` to the canonical domain is **not enabled**, and
its feasibility is **unverified**. If it is ever required, enable it as follows — none of
these steps have been performed:
1. **Cloudflare DNS prerequisite:** confirm the `www` subdomain exists as a DNS record in
   the KejaLens Cloudflare zone (e.g. a `CNAME` for `www.kejalens.ellines.co.ke` pointing
   at the Pages deployment), otherwise Cloudflare Redirect Rules cannot match requests to
   that hostname.
2. **Cloudflare Redirect Rule:** add a rule matching hostname
   `www.kejalens.ellines.co.ke` with a dynamic 301 redirect to
   `https://kejalens.ellines.co.ke` plus the preserved path and query string.
3. **Optional static-export fallback:** the Cloudflare Pages static export can also serve a
   redirect from a `public/_redirects` file with the line
   `https://www.kejalens.ellines.co.ke/* https://kejalens.ellines.co.ke/:splat 301`.
   Only add this after the DNS record exists; a `_redirects` rule without DNS for the www
   host has no effect.
### 8.3 API host status — UNVERIFIED
The API target is `https://api.kejalens.ellines.co.ke/api/v1`. This host's runtime
availability is **UNVERIFIED**: no request against it has been confirmed in this work. Do
not treat the API as operational until it has been independently verified (DNS record,
routing to the API deployment, and a successful authenticated request from the web origin).

---

## 9. Listing Media ClamAV Scanning — Dispositions and Accepted Residuals

Confirmed listing media (`POST /listings/media/confirm`) is scanned asynchronously from ClamAV.
Objects are streamed to the daemon in chunked INSTREAM writes — media is never buffered whole in
memory, including video uploads up to the presigned-upload size cap.

Scan dispositions recorded on `ListingImage.scanStatus`:

- `CLEAN` — the object may surface on every public read path (covers, galleries, search hydration)
  and is included in the nightly encrypted Drive MEDIA backup.
- `INFECTED` — the R2 object and the image row are deleted immediately; the Drive backup
  bookkeeping (`BackupFileRecord`) for the storage key is invalidated so the object is never restored.
- `FAILED` — the scan could not run (ClamAV unreachable, object unreadable). The upload stands, the
  row stays hidden from public reads, and the retry sweep (every 30 minutes) re-scans it. After
  `MAX_SCAN_ATTEMPTS` (5) consecutive failures the row and object are purged with an
  audited `LISTING_MEDIA_SCAN_ABANDONED` event, so unscannable media cannot remain publicly
  fetchable indefinitely.
- `SKIPPED_TOO_LARGE` — the object exceeds `CLAMAV_MAX_SCAN_BYTES` (default 100 MB). It is never
  sent to ClamAV, never re-fetched by the sweep, and never surfaced on public read paths. Resolve by
  re-encoding/replacing the media below the cap or by consciously raising the env cap and re-running
  the confirm flow.

Accepted residuals (documented, deliberately not implemented):

1. **Public-bucket fetch window before terminal disposition.** Listing media lives in a public R2
   bucket behind a deterministic base URL. DB-driven surfaces gate on `CLEAN`, but the raw object
   URL remains fetchable while a row is `PENDING`, during bounded `FAILED` retries, and until an
   oversize `SKIPPED_TOO_LARGE` row is resolved by an operator. The retry budget bounds the
   `FAILED` window; the others are accepted.
2. **Drive copies of purged media age out via retention.** When an object is removed (infected,
   scan-abandoned, listing archived/soft-deleted, account deletion) the `BackupFileRecord` rows are
   invalidated so restores never resurrect it, but an already-uploaded encrypted Drive copy is not
   deleted immediately; it is removed when the backup retention window for its category expires.
