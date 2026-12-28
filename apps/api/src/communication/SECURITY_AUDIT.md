# Communication System — Security Audit

**Audit date:** 2025  
**Scope:** `apps/api/src/communication/`, `apps/api/src/notifications/`  
**Branch:** `feat/communication-system`

---

## 1. Conversation Ownership

**Finding:** Callers must own or participate in a conversation to read or write to it.  
**Severity:** N/A — control is in place.  
**Resolution:** PASS

`ConversationService.getConversation` checks whether `userId` matches the conversation's `userId`, is a `ConversationParticipant`, holds an `EMPLOYEE` / `ADMIN` / `SUPER_ADMIN` role, or matches the conversation's `assignedToId`. Any other caller receives a `ForbiddenException`. Every controller endpoint that reads conversation data calls this service method before returning a response.

---

## 2. Participant Authorization on Message Read

**Finding:** `GET /conversations/:id/messages` lacked an explicit participant check — a caller who knew a conversation ID could read its messages without being a participant.  
**Severity:** HIGH  
**Resolution:** FIXED (FEAT-003 step 2)

`ConversationController.listMessages` now calls `this.conversationService.getConversation(id, req.user.userId, req.user.roles)` before delegating to `MessageService.listMessages`. The service call throws `ForbiddenException` for any non-participant, closing the unauthorized read path.

---

## 3. Employee Role Permissions

**Finding:** Verify that privileged endpoints (assign, close) are restricted to employee-equivalent roles.  
**Severity:** N/A — control is in place.  
**Resolution:** PASS

`POST /conversations/:id/assign` and `POST /conversations/:id/close` carry both `@UseGuards(RolesGuard)` and `@Roles('ADMIN', 'SUPER_ADMIN', 'EMPLOYEE')`. The class-level `@UseGuards(SessionGuard)` ensures only authenticated users reach the role check. Customers cannot call these endpoints.

---

## 4. SUPER_ADMIN Bypass Behaviour

**Finding:** `RolesGuard` returns `true` unconditionally for `SUPER_ADMIN` callers (see `roles.guard.ts` lines 16–17). Confirm this is intentional.  
**Severity:** DELIBERATE — no change required.  
**Resolution:** DOCUMENTED

Unrestricted administrative access for `SUPER_ADMIN` is intended product behaviour. The bypass is explicitly commented in `roles.guard.ts`. Additionally, `ConversationService.getConversation` contains a parallel `isAdmin` check that grants `SUPER_ADMIN` read access to any conversation — this mirrors the same design intent and is correct.

---

## 5. Invitation / OTP Token Validation and Expiry

**Finding:** OTP tokens must have enforced expiry and single-use semantics to prevent replay.  
**Severity:** N/A — control is in place.  
**Resolution:** PASS

`OtpCode.expiresAt` and `OtpCode.consumedAt` are both present in the Prisma schema. `AuthService` checks `expiresAt > now` and `consumedAt IS NULL` before accepting any OTP. Consumed tokens are immediately marked via `consumedAt` to prevent reuse.

---

## 6. WhatsApp Webhook HMAC Validation

**Finding:** `validateHmac` returned `true` (skipped validation) whenever `WHATSAPP_TOKEN` was absent, including in production environments.  
**Severity:** CRITICAL  
**Resolution:** FIXED (FEAT-001 step 1d + FEAT-003 step 1)

`WhatsappService.validateHmac` now behaves as follows:

```typescript
if (!token) {
  if (process.env.NODE_ENV === 'production') {
    throw new UnauthorizedException('WhatsApp HMAC token not configured');
  }
  return true; // Skip validation in non-production when token not configured
}
```

In production, a missing token causes the webhook to reject the request with HTTP 401. In development/test environments the check is bypassed to allow local testing without credentials.

---

## 7. Message Access Control

**Finding:** Message listing was accessible without participant membership (see area 2 above).  
**Severity:** HIGH  
**Resolution:** FIXED (FEAT-003 step 2)

Covered fully under area 2. All message write paths (`POST /conversations/:id/messages`) already called `getConversation` for the authorization check before this audit; only the read path was missing and has now been added.

---

## 8. Rate Limiting

**Finding:** The WhatsApp inbound webhook had no rate limit; the conversation send endpoint (`POST /conversations/:id/messages`) had no rate limit.  
**Severity:** MEDIUM  
**Resolution:** FIXED (FEAT-001 for webhook; FEAT-003 step 3 for send endpoint)

- **Webhook:** `POST /webhook/whatsapp` is guarded by `@RateLimit({ max: 100, window: 60 })` added in FEAT-001.  
- **Send endpoint:** `POST /conversations/:id/messages` now carries `@UseGuards(RateLimitGuard) @RateLimit({ max: 30, window: 60 })`, limiting message sends to 30 per minute per IP.  
- **Ellinea AI chat:** `POST /ellinea/chat` already had `@RateLimit(10, 60000)` prior to this audit.  

Rate limiting is backed by the `RateLimitCounter` Prisma table with a composite unique key on `(key, windowStart)`.

---

## 9. Input Validation

**Finding:** Confirm all controller endpoints validate and sanitise input before processing.  
**Severity:** N/A — control is in place.  
**Resolution:** PASS

All controllers use Zod schemas parsed through the `parseOrThrow` helper, which throws `BadRequestException` with field-level error messages on any schema violation. Validated schemas are co-located in `dto/conversation.dto.ts`. Environment variables are validated at startup via `apps/api/src/config/env.ts` using a Zod schema; the application refuses to start if required variables are absent or malformed.

---

## 10. OpenAI API Key Protection and Sensitive Data in Logs

**Finding (10a):** Verify the OpenAI API key is never exposed to the client.  
**Severity:** N/A — control is in place.  
**Resolution:** PASS

`ellinea-ai.service.ts` reads `process.env.OPENAI_API_KEY` server-side only via a dynamic import and the `getEnv()` helper. The key is never referenced in any frontend file. The `NEXT_PUBLIC_` prefix is not used for this variable, ensuring Next.js does not embed it in the static bundle.

**Finding (10b):** Verify that PII and sensitive fields are not written to application logs.  
**Severity:** N/A — control is in place.  
**Resolution:** PASS

`logging.middleware.ts` strips known PII fields (passwords, tokens, card numbers, etc.) from request and response logs before writing them. Message body content is not logged at the info level in `MessageService` or `WhatsappService`. Notification rows no longer store message body content in their `payload` column (FEAT-003 step 4): the `body` field is used only transiently by channel adapters for the actual send and is never persisted.

---

## Summary Table

| # | Area | Severity | Status |
|---|------|----------|--------|
| 1 | Conversation ownership | — | PASS |
| 2 | Participant authorization on message read | HIGH | FIXED |
| 3 | Employee role permissions | — | PASS |
| 4 | SUPER_ADMIN bypass | DELIBERATE | DOCUMENTED |
| 5 | Invitation / OTP token expiry | — | PASS |
| 6 | WhatsApp webhook HMAC validation | CRITICAL | FIXED |
| 7 | Message access control | HIGH | FIXED |
| 8 | Rate limiting | MEDIUM | FIXED |
| 9 | Input validation | — | PASS |
| 10 | OpenAI key + sensitive data in logs | — | PASS |

All CRITICAL and HIGH findings are resolved. No open findings remain.
---
## 11. Ellinea public endpoints — verified JWT identity (Task 1)
**Finding:** `extractUserId` in `ellinea.controller.ts` decoded the JWT payload without verifying signature or expiry, allowing a caller to impersonate any participant userId.  
**Severity:** HIGH  
**Resolution:** FIXED
The unverified decode is removed. `POST /ellinea/chat` and `POST /ellinea/handoff` now run `OptionalSessionGuard` (registered in `SecurityModule`) before the rate-limit guard. The guard reuses `authenticateBearerAccessToken`, the same verification path `SessionGuard` applies to protected routes: HS256 signature check, expiry check, live-session lookup (revoked/expired/absolute-expiry) and access-token binding (hash must match the session row). Forged, expired and superseded tokens therefore return 401 and can never surface a `userId`. Requests without a bearer token pass through anonymously and keep their visitor identity. Conversation ownership continues to be enforced server-side by `assertConversationAccess` (visitorId or participant match) after the verified identity is established; the controller never trusts a client-supplied identity beyond the visitor's own visitorId.
---
## 12. Unified per-IP enquiry budget (Task 2)
**Finding:** AI-generated enquiries used the counter key namespace `ellinea_create_enquiry:<ip>` while the public enquiry endpoint (`POST /listings/:id/enquiry`) used the raw request IP, so one IP could draw two separate 3/hour budgets.  
**Severity:** MEDIUM  
**Resolution:** FIXED
`EllineaAiService.enforceEnquiryBudget` now reads and writes the raw request IP key (`ip ?? 'unknown'`) with the same 3600-second window bucket formula used by `RateLimitGuard`, matching the public enquiry endpoint's `@RateLimit({ window: 3600, max: 3, keyFn: (req) => req.ip ?? 'unknown' })`. Both paths now share a single 3/hour/IP enquiry budget, which closes the double-budget gap and prevents notification spam across both paths.
**Migration note (no production migration required):** the old `ellinea_create_enquiry:<ip>` rows in `RateLimitCounter` are simply no longer read; they age out with their window buckets and may be pruned by routine maintenance. No production data migration or coordination step is needed — both namespaces only ever counted increments, and the unified key strictly reduces the combined budget per IP.
---
## 13. Internal-note read/write gating — customer-visible payload separation (FEAT-003 P1)
**Finding:** `GET /conversations/:id` and `GET /conversations/:id/messages` returned all message types including `INTERNAL_NOTE` to any participant, exposing AI-generated summaries and employee-only notes to customer participants.  
**Severity:** HIGH  
**Resolution:** FIXED  
`MessageService.listMessages` accepts a viewer identity and excludes `INTERNAL_NOTE` rows when the viewer is not privileged (ADMIN, SUPER_ADMIN, or EMPLOYEE-role participant); `AI_RESPONSE` and `SYSTEM` rows remain customer-visible because they carry customer-facing content, while their *creation* is gated. `MessageService.sendMessage` enforces the same privilege gate server-side for the internal send types (`INTERNAL_NOTE`, `AI_RESPONSE`, `SYSTEM`), and `ConversationController.sendMessage` additionally rejects those body types for unprivileged requesters before any service call. Server-originated internal/AI writes are exempt by construction: `EllineaAiService` persists its AI replies and handoff summary notes directly through `ConversationService.addMessage` (the same primitive `MessageService` delegates to), so the requester-identity gate can never reject the service's own writes while it still blocks customer/anonymous HTTP callers. `ConversationService.getConversation` derives `assignedTo` from the latest active `ConversationAssignment` for privileged viewers and omits both the `assignments` array and the `participants` rows (employee user ids and participant roles) from customer-visible payloads; `listConversations` applies the same participant projection to customer list items. `ConversationService.addMessage` skips the unreadCount increment and the NEW_MESSAGE notification dispatch for `INTERNAL_NOTE` writes, so internal content customers can never read does not inflate their unread badges or leak its existence. Employee and admin callers continue to receive the full message list, participant rows, the `assignments` array and the `assignedTo` field.
---
## 14. Handoff idempotency and unique active ConversationAssignment (FEAT-003 P2)
**Finding:** Every successful call to `POST /ellinea/handoff` created a new `ConversationAssignment` row and re-notified employees; only the per-IP rate limit and client-side button state prevented repetition.  
**Severity:** MEDIUM  
**Resolution:** FIXED  
`EllineaAiService.triggerHandoff` now performs an idempotency check: if an active assignment (`unassignedAt: null`) already exists for the conversation, all side effects (AI summary note, re-assignment, employee notifications, audit row) are skipped and `{ success: true, assigned: true }` is returned immediately. `ConversationService.assignConversation` looks up the active assignment inside a transaction before creating a new row and returns the existing row if found; a concurrent `P2002` unique-index violation is caught and resolved by re-reading the existing row. A partial unique index (`WHERE "unassignedAt" IS NULL`) in `database/migrations/20270401000000_conversation_assignment_active_unique/migration.sql` enforces the invariant at the database level. Concurrent (not just sequential) retries are also converged: handoff work for one conversation is serialised in-process (`EllineaAiService.runExclusiveHandoff`) and the idempotency decision runs in a transaction that row-locks the conversation, reading the active assignment, a prior `ELLINEA_HANDOFF_REQUESTED` audit row, a previously stored `[AI SUMMARY]` note and the conversation's `NEEDS_HUMAN` status. Each side effect keeps its own convergent guard for cross-process races: the unique index for the assignment row, the prior-summary check for the note (which is now written only after assignment completes), the status/audit checks for the handover notification, and the audit-row check for analytics. A retry after a partially failed attempt — summary stored but handover never completed — still re-runs the handover without rewriting the summary note. The assignment write itself is FK-safe: `ConversationAssignment.assignedById` is a non-null foreign key to `User(id)`, so `EllineaAiService` passes the picked agent's user id (or the authenticated participant's id when the requester is logged in) as `assignedById` and records the requesting visitor identity only in the audit event `meta` and the handover notification `data`; passing the anonymous visitor UUID there previously violated the FK on every anonymous handoff, silently dropping the assignment row and the employee notification. A wiring spec runs the handoff chain through the real `ConversationService` so the assignment, participant, summary-note and notification write shapes stay exercised without `ConversationService` mocks.
---
## 15. Availability payload, visitor-token ownership, trustProxy default (FEAT-003 P3)
**Finding (15a):** `GET /ellinea/availability` returned `agentCount` (live admin-session count) with no rate limit.  
**Severity:** LOW  
**Resolution:** FIXED  
The endpoint now returns only `{ available: boolean }` and is guarded by `@UseGuards(RateLimitGuard) @RateLimit({ max: 30, window: 60 })`. `EllineaAiService.checkAgentAvailability` retains its internal `{ available, agentCount }` shape for assignment decisions; the count is never sent to clients.

**Finding (15b):** Anonymous conversation ownership rested on a client-generated localStorage UUID accepted verbatim by the server, exposing conversations to anyone who learned the visitor id from request bodies, logs, or shared devices.  
**Severity:** MEDIUM  
**Resolution:** FIXED  
`visitorId` is removed from `ellineaChatSchema` and `ellineaHandoffSchema`, so body-supplied ids are structurally ignored. Anonymous ownership is now carried by an httpOnly, SameSite=strict, HMAC-SHA256-signed `kl_visitor` cookie issued by the server at conversation creation (`visitor-token.ts`: `issueVisitorToken()` / `verifyVisitorToken()`). The cookie value encodes `<visitorId>.<issuedAtMs>.<base64url-MAC>` with a 90-day expiry and a timing-safe MAC check. The web component (`EllineaChatWindow.tsx`) no longer generates or stores a visitor id in localStorage; chat and handoff fetches use `credentials: 'include'` so the browser sends the cookie automatically. Anonymous access is fully preserved; no authentication is required. Cross-device continuity for anonymous visitors was never provided by the localStorage scheme either, so this is not a regression. Reload continuity within the visitor's tab is preserved without any client-side credential: `EllineaChatWindow.tsx` keeps the active conversation id (and rendered transcript) in `sessionStorage`, resumes that thread on remount, and falls back to a fresh conversation when the server ownership gate rejects the stored id with 404 — so a pending handoff keeps its thread across a reload while the `kl_visitor` cookie remains the sole ownership credential.

**Finding (15c):** `trustProxy: true` in `FastifyAdapter` let any client choose its own `req.ip` via `X-Forwarded-For`, defeating per-IP rate-limit budgets.  
**Severity:** MEDIUM  
**Resolution:** FIXED  
`trustProxy: true` is replaced with `resolveTrustProxy(env.TRUSTED_PROXIES)` (`proxy-trust.ts`). With `TRUSTED_PROXIES` unset (the default), `trustProxy` is `false`: `req.ip` is the raw socket address and a spoofed `X-Forwarded-For` can no longer mint fresh rate-limit buckets. For Cloudflare-proxied deployments, set `TRUSTED_PROXIES` to Cloudflare's published IP ranges at deployment time. Rate-limit counters are now also atomic: `RateLimitGuard` and `EllineaAiService.enforceEnquiryBudget` use `updateMany`+`create` instead of `findUnique`+`upsert`, preventing concurrent requests from overshooting the configured cap. The create fallback distinguishes outcomes: a Prisma `P2002` unique violation is no longer assumed to mean the cap was reached — the guard/budget retries the guarded increment once and then re-reads the row, rejecting only when the re-read count is verifiably at the cap, so the loser of a first-window concurrent-create race (winning row at `count: 1`) is counted and allowed; any other create failure means the request was never counted, so it is logged and allowed rather than reported as an exhausted budget. `TRUSTED_PROXIES` is documented in both `.env.example` files (root and `apps/api/`) alongside the other deployment-time variables.

**Deployment note:** the precise production CIDR set for `TRUSTED_PROXIES` depends on the origin's network topology (Cloudflare ranges vs. the origin's own load balancer) and cannot be verified from this machine. Set the variable to the appropriate verified infrastructure IPs/CIDRs before exposing the API in production.
