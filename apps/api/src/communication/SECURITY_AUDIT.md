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
