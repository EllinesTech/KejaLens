# Security Audit — Communication System

**Branch:** feat/communication-system  
**Audit date:** 2025-01  
**Auditor:** automated review (FEAT-001)

---

## 1. Conversation Ownership & Participant Authorization

| Finding | Severity | Status |
|---------|----------|--------|
| `GET /conversations/:id/messages` had no ownership check — any authenticated user could read any conversation's messages | High | **Fixed** (FEAT-001): `getConversation` guard added to `listMessages` handler |
| `POST /conversations/:id/messages` had no participant check — any authenticated user could post to any conversation | High | **Fixed** (FEAT-001): `getConversation` guard added to `sendMessage` handler |

`ConversationService.getConversation` throws `ForbiddenException` when the requester is not a participant (non-admins only). `ADMIN` and `SUPER_ADMIN` roles bypass participant checks by design.

## 2. Employee Role Permissions

Endpoints restricted to `ADMIN`, `SUPER_ADMIN`, `EMPLOYEE` via `@UseGuards(RolesGuard) @Roles(...)`:
- `POST /conversations/:id/assign`
- `POST /conversations/:id/close`

The `POST /conversations/:id/messages` endpoint intentionally accepts any authenticated participant (customers send messages too); enforcement is via the participant check, not role restriction.

## 3. SUPER_ADMIN Bypass Behaviour

`SUPER_ADMIN` and `ADMIN` roles bypass the participant membership check in `getConversation`, matching the intended behaviour (admins can view any conversation for support purposes). This is explicit in `ConversationService.getConversation`.

## 4. WhatsApp Webhook Validation

| Finding | Severity | Status |
|---------|----------|--------|
| `validateHmac` returned `true` (skip validation) when `WHATSAPP_TOKEN` was absent, even in production | High | **Fixed** (FEAT-001): throws `UnauthorizedException` in production when token is absent; still skips in development/test |
| Webhook POST endpoint had no rate limiting | Medium | **Fixed** (FEAT-001): `@RateLimit({ max: 60, window: 60 })` added to webhook POST |

## 5. WhatsApp Outbound — 24-Hour Window

Outbound messages via `sendOutboundForConversation` now enforce the WhatsApp 24-hour customer service window. If the last inbound message is older than 24 hours (or missing), a `400 BadRequestException` is thrown with `'24-hour messaging window has expired; use a template message.'` Callers must use template messages outside this window.

## 6. Duplicate / Idempotency Protection

`sendOutboundForConversation` checks for an identical `WHATSAPP_OUTBOUND` message with status `SENT` sent within the last 60 seconds for the same conversation and body. If found, the duplicate request is silently dropped.

## 7. Message Delivery Status Recording

`sendOutbound` now accepts an optional `messageDbId` parameter. It updates `Message.status` to `FAILED` on a non-2xx response, or leaves it at the default `SENT` on success. DB update errors are caught and logged separately so they don't swallow the original send error.

## 8. Rate Limiting

| Endpoint | Limit |
|----------|-------|
| `POST /whatsapp/webhook` | 60 req/min per IP |
| `POST /conversations/:id/messages` | 30 req/min per IP |

`RateLimitGuard` stores counters in the `RateLimitCounter` table (Prisma-backed). The guard is `@Global` via `SecurityModule`.

## 9. Sensitive Information in API Responses

`RedactInterceptor` redacts the following keys from all API responses:
- `passwordHash`, `tokenHash`, `codeHash`, `totpSecretEncrypted` (pre-existing)
- `openaiApiKey`, `accessToken`, `whatsappToken`, `token` (added FEAT-001)

The key `body` was explicitly NOT added to the redact list — it would suppress message bodies from conversation responses, breaking the inbox UI.

## 10. Notification Payload Safety

`ConversationService.addMessage` dispatches `NEW_MESSAGE` notifications with a generic body (`'You have a new message in a conversation.'`) and only `{ conversationId }` in the data payload. Message content is never included in notification payloads.

## 11. OpenAI API Key Protection

The `OPENAI_API_KEY` is read server-side only via `getEnv()` in `EllineaAiService`. It is never sent to the frontend. The `RedactInterceptor` now also redacts the key `openaiApiKey` from any response object.

## 12. Invitation Token Validation and Expiry

Not in scope of FEAT-001. The invitation token system is handled by the `auth` module. Token expiry is enforced at the DB level (`invitationExpiresAt`) in the `AuthService`.

## 13. Input Validation

All controller endpoints use `parseOrThrow(schema, body)` with Zod schemas. Invalid input results in a `400 BadRequestException` with a descriptive message. DTO schemas are defined in `communication/dto/conversation.dto.ts`.

## 14. Remaining Recommendations

| Item | Priority | Action required |
|------|----------|-----------------|
| Template message fallback | Medium | When 24-h window expires, the API returns 400. A future feature should allow sending pre-approved WhatsApp template messages automatically. |
| Webhook signature key rotation | Medium | WHATSAPP_TOKEN rotation procedure needs documentation in ops runbook. |
| Audit log for conversation access | Low | Currently no audit trail for ADMIN/SUPER_ADMIN accessing arbitrary conversations. Consider adding an audit log entry in `getConversation` for elevated access. |
| Rate limit on `GET /conversations` | Low | Currently no rate limit on list endpoints; add if abuse is observed. |

---

*This document should be updated as security-relevant changes are made to the communication module.*
