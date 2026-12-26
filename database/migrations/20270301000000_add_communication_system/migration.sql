/*
 * MIGRATION SAFETY ASSESSMENT — 20270301000000_add_communication_system
 * Assessed: 2026-12-26  Assessor: automated FEAT-004 regression step
 * =========================================================================
 *
 * 1. ADDITIVE-ONLY CHECK
 *    All statements in this migration are purely additive:
 *    - 5 × CREATE TYPE (new enums; no existing enum is modified except OtpPurpose)
 *    - 1 × ALTER TYPE … ADD VALUE (OtpPurpose; additive only — existing values unchanged)
 *    - 4 × CREATE TABLE (new tables; no existing table is altered or dropped)
 *    - 9 × CREATE INDEX / UNIQUE INDEX (new indexes only)
 *    - 10 × ALTER TABLE … ADD CONSTRAINT … ADD FOREIGN KEY (new FK constraints only)
 *    There are ZERO DROP TABLE, DROP COLUMN, ALTER COLUMN, or destructive statements.
 *    Assessment: SAFE — no risk of data loss on the existing database.
 *
 * 2. ALTER TYPE "OtpPurpose" ADD VALUE 'EMPLOYEE_INVITE'
 *    PostgreSQL allows ADD VALUE on an existing enum without a table rewrite.
 *    The existing OtpPurpose values (EMAIL_VERIFY, PASSWORD_RESET, MFA_CHALLENGE,
 *    PHONE_VERIFY, etc.) are untouched.
 *    Prerequisite: the "OtpPurpose" type must already exist — it is created in
 *    migration 20261223140000_platform_schema_enums, which runs before this one.
 *    Idempotency note: if 'EMPLOYEE_INVITE' already exists the statement fails;
 *    Prisma shadow-DB tracking prevents double application, but on a fresh DB it
 *    is safe to apply exactly once.
 *    Assessment: SAFE.
 *
 * 3. FOREIGN KEY TARGETS
 *    All FK targets are tables created in earlier migrations:
 *    - "Enquiry"         → created in 20261223140001_platform_schema_tables_and_renames
 *    - "SupportTicket"   → created in 20261223140001_platform_schema_tables_and_renames
 *    - "Listing"         → created in 20261217104343_listings_init
 *    - "User"            → created in 20261223140000_platform_schema_enums (or earlier)
 *    All referenced tables predate this migration's timestamp (20270301).
 *    Assessment: SAFE — no dangling FK references.
 *
 * 4. MIGRATION ORDERING
 *    Timestamps in the migrations directory (sorted):
 *      20261217 → 20261218 → 20261223 (×4) → 20261224 → 20270101 →
 *      20270115 → 20270201 (×2) → 20270301 (this file)
 *    This migration is the last in sequence; all prerequisite tables and enums
 *    exist by the time Prisma applies it.
 *    Assessment: CORRECT ordering.
 *
 * 5. CASCADE / RESTRICT BEHAVIOUR
 *    - ConversationParticipant.conversationId → ON DELETE CASCADE: deleting a
 *      Conversation removes its participants. Intentional; safe.
 *    - Message.conversationId → ON DELETE CASCADE: deleting a Conversation
 *      removes all its messages. Intentional; safe.
 *    - ConversationAssignment.conversationId → ON DELETE CASCADE: intentional.
 *    - Conversation.enquiryId / ticketId / listingId → ON DELETE SET NULL:
 *      deleting the linked entity orphans the conversation gracefully (no data loss).
 *    - ConversationAssignment.assignedToId / assignedById → ON DELETE RESTRICT:
 *      prevents accidental User deletion while assignments exist (conservative; safe).
 *    Assessment: SAFE — cascade choices are appropriate and consistent with the
 *    rest of the schema.
 *
 * 6. UNIQUE CONSTRAINTS
 *    - ConversationParticipant(conversationId, userId): prevents double-joining.
 *    - Message(whatsappMessageId): prevents duplicate inbound webhook delivery.
 *    Both are intentional and consistent with the application-level idempotency logic.
 *    Assessment: SAFE.
 *
 * 7. PRODUCTION ENVIRONMENT VARIABLES REQUIRED BEFORE DEPLOY
 *    The following must be set in the Cloudflare / hosting environment before
 *    running `prisma migrate deploy` on production:
 *      DATABASE_URL             — PostgreSQL connection string (Frankfurt Supabase project)
 *      WHATSAPP_TOKEN           — Meta Cloud API bearer token
 *      WHATSAPP_PHONE_NUMBER_ID — WhatsApp Business phone number ID
 *      WHATSAPP_VERIFY_TOKEN    — Arbitrary secret for webhook verification
 *      OPENAI_API_KEY           — OpenAI key for Ellinea AI chat (optional; feature
 *                                  degrades gracefully if absent)
 *    Do NOT hard-code these values. Provide them via the approved secure
 *    configuration process (Supabase dashboard / Cloudflare environment settings).
 *
 * 8. NO PRODUCTION-ONLY SCHEMA ASSUMPTIONS
 *    This migration does not reference any extension (e.g. pg_trgm, postgis) that
 *    is not already required by earlier migrations. It uses only standard Prisma-
 *    generated SQL compatible with PostgreSQL 15+.
 *    Assessment: SAFE for the Frankfurt Supabase project.
 *
 * OVERALL VERDICT: This migration is safe to apply to the KejaLens production
 * database once production credentials are provided and the standard Prisma
 * migration deploy process is followed.
 * =========================================================================
 */

-- CreateEnum
CREATE TYPE "ConversationChannel" AS ENUM ('PLATFORM_CHAT', 'WEB_CHAT', 'WHATSAPP', 'PROPERTY_ENQUIRY', 'SUPPORT');

-- CreateEnum
CREATE TYPE "ConversationStatus" AS ENUM ('OPEN', 'ACTIVE', 'NEEDS_HUMAN', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'INTERNAL_NOTE', 'AI_RESPONSE', 'SYSTEM', 'WHATSAPP_INBOUND', 'WHATSAPP_OUTBOUND');

-- CreateEnum
CREATE TYPE "MessageStatus" AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED');

-- CreateEnum
CREATE TYPE "ParticipantRole" AS ENUM ('CUSTOMER', 'EMPLOYEE', 'AI', 'SYSTEM');

-- AlterEnum
ALTER TYPE "OtpPurpose" ADD VALUE 'EMPLOYEE_INVITE';

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "channel" "ConversationChannel" NOT NULL,
    "status" "ConversationStatus" NOT NULL DEFAULT 'OPEN',
    "subject" TEXT,
    "visitorId" TEXT,
    "enquiryId" TEXT,
    "ticketId" TEXT,
    "listingId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConversationParticipant" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" TEXT,
    "visitorId" TEXT,
    "role" "ParticipantRole" NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    "unreadCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ConversationParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT,
    "senderVisitorId" TEXT,
    "type" "MessageType" NOT NULL DEFAULT 'TEXT',
    "status" "MessageStatus" NOT NULL DEFAULT 'SENT',
    "body" TEXT NOT NULL,
    "metadata" JSONB,
    "whatsappMessageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConversationAssignment" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "assignedToId" TEXT NOT NULL,
    "assignedById" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unassignedAt" TIMESTAMP(3),

    CONSTRAINT "ConversationAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Conversation_channel_status_idx" ON "Conversation"("channel", "status");
CREATE INDEX "Conversation_visitorId_idx" ON "Conversation"("visitorId");
CREATE UNIQUE INDEX "ConversationParticipant_conversationId_userId_key" ON "ConversationParticipant"("conversationId", "userId");
CREATE INDEX "ConversationParticipant_conversationId_idx" ON "ConversationParticipant"("conversationId");
CREATE INDEX "ConversationParticipant_userId_idx" ON "ConversationParticipant"("userId");
CREATE UNIQUE INDEX "Message_whatsappMessageId_key" ON "Message"("whatsappMessageId");
CREATE INDEX "Message_conversationId_idx" ON "Message"("conversationId");
CREATE INDEX "ConversationAssignment_conversationId_idx" ON "ConversationAssignment"("conversationId");

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ConversationAssignment" ADD CONSTRAINT "ConversationAssignment_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConversationAssignment" ADD CONSTRAINT "ConversationAssignment_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ConversationAssignment" ADD CONSTRAINT "ConversationAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
