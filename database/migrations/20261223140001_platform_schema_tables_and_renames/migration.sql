-- Platform schema extension, part 2: table renames, column renames with
-- data-preserving casts/backfills, new tables, foreign keys and indexes.
-- Generated with `prisma migrate diff --from-url ... --to-schema-datamodel`,
-- then hand-edited: every DROP COLUMN / DROP TABLE emitted for a renamed
-- field/model was rewritten as ALTER ... RENAME so existing rows survive.

-- ---------------------------------------------------------------------------
-- Model rename: UserRole -> UserRoleAssignment (rename, never drop/recreate)
-- Done FIRST because the table's composite row type occupies the type name
-- "UserRole", which the new enum below needs.
-- ---------------------------------------------------------------------------
ALTER TABLE "UserRole" RENAME TO "UserRoleAssignment";
ALTER TABLE "UserRoleAssignment" RENAME CONSTRAINT "UserRole_pkey" TO "UserRoleAssignment_pkey";
ALTER TABLE "UserRoleAssignment" RENAME CONSTRAINT "UserRole_userId_fkey" TO "UserRoleAssignment_userId_fkey";
ALTER INDEX "UserRole_userId_role_key" RENAME TO "UserRoleAssignment_userId_role_key";

-- ---------------------------------------------------------------------------
-- New enums (ImageKind is dropped at the end, after its column is migrated)
-- ---------------------------------------------------------------------------
-- CreateEnum
CREATE TYPE "FurnishedStatus" AS ENUM ('FURNISHED', 'SEMI_FURNISHED', 'UNFURNISHED');

-- CreateEnum
CREATE TYPE "PropertyCondition" AS ENUM ('NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'NEEDS_WORK');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SEEKER', 'OWNER', 'LANDLORD', 'AGENT', 'DEVELOPER', 'ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('MPESA', 'PAYSTACK', 'MANUAL');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('PHOTO', 'VIDEO', 'FLOOR_PLAN', 'DOCUMENT');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_CUSTOMER', 'ESCALATED', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "TicketPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'SMS', 'IN_APP', 'PUSH');

-- CreateEnum
CREATE TYPE "LocationLevel" AS ENUM ('COUNTRY', 'COUNTY', 'SUB_COUNTY', 'TOWN', 'NEIGHBOURHOOD');

-- ---------------------------------------------------------------------------
-- ListingImage: kind->type (ImageKind->MediaType), byteSize->sizeBytes,
-- position->sortOrder, storageKey/mimeType become required with backfills.
-- Backfill policy (documented): legacy rows carry their asset path in
-- urlOrPath, so storageKey is backfilled from urlOrPath where non-blank and
-- with the sentinel 'pending-migration/<row id>' otherwise. mimeType falls
-- back to 'application/octet-stream' and sizeBytes to 0 (unknown) so the NOT
-- NULL constraints can land without dropping any row.
-- ---------------------------------------------------------------------------
DROP INDEX "ListingImage_listingId_urlOrPath_key";

ALTER TABLE "ListingImage" RENAME COLUMN "kind" TO "type";
ALTER TABLE "ListingImage" ALTER COLUMN "type" TYPE "MediaType" USING (
  CASE "type"::text
    WHEN 'BUNDLED_ASSET' THEN 'PHOTO'::"MediaType"
    WHEN 'UPLOADED' THEN 'PHOTO'::"MediaType"
    ELSE 'PHOTO'::"MediaType"
  END
);
ALTER TABLE "ListingImage" RENAME COLUMN "byteSize" TO "sizeBytes";
UPDATE "ListingImage" SET "sizeBytes" = 0 WHERE "sizeBytes" IS NULL;
ALTER TABLE "ListingImage" ALTER COLUMN "sizeBytes" SET NOT NULL;
ALTER TABLE "ListingImage" RENAME COLUMN "position" TO "sortOrder";
ALTER TABLE "ListingImage" ALTER COLUMN "sortOrder" SET DEFAULT 0;
UPDATE "ListingImage"
SET "storageKey" = COALESCE(NULLIF(btrim("urlOrPath"), ''), 'pending-migration/' || "id")
WHERE "storageKey" IS NULL;
ALTER TABLE "ListingImage" ALTER COLUMN "storageKey" SET NOT NULL;
UPDATE "ListingImage" SET "mimeType" = 'application/octet-stream' WHERE "mimeType" IS NULL;
ALTER TABLE "ListingImage" ALTER COLUMN "mimeType" SET NOT NULL;
ALTER TABLE "ListingImage" ALTER COLUMN "urlOrPath" DROP NOT NULL;
ALTER TABLE "ListingImage" ADD COLUMN "altText" TEXT,
ADD COLUMN "height" INTEGER,
ADD COLUMN "width" INTEGER;

-- ---------------------------------------------------------------------------
-- AuditEvent field renames with a safe String->Json cast for detailJson->meta.
-- NULL and blank-string payloads become SQL NULL instead of failing the cast.
-- ---------------------------------------------------------------------------
ALTER TABLE "AuditEvent" RENAME COLUMN "actorUserId" TO "actorId";
ALTER TABLE "AuditEvent" RENAME COLUMN "entityType" TO "targetType";
ALTER TABLE "AuditEvent" RENAME COLUMN "entityId" TO "targetId";
ALTER TABLE "AuditEvent" RENAME COLUMN "detailJson" TO "meta";
ALTER TABLE "AuditEvent" RENAME COLUMN "ipHash" TO "ipAddress";
ALTER TABLE "AuditEvent" RENAME COLUMN "at" TO "createdAt";
ALTER TABLE "AuditEvent" ALTER COLUMN "meta" TYPE JSONB USING (
  CASE
    WHEN "meta" IS NULL THEN NULL
    WHEN btrim("meta") = '' THEN NULL
    ELSE "meta"::jsonb
  END
);
ALTER TABLE "AuditEvent" ALTER COLUMN "targetType" DROP NOT NULL;
ALTER TABLE "AuditEvent" ALTER COLUMN "targetId" DROP NOT NULL;

-- ---------------------------------------------------------------------------
-- Enquiry: senderId->seekerId rename plus lifecycle timestamps.
-- ---------------------------------------------------------------------------
ALTER TABLE "Enquiry" RENAME COLUMN "senderId" TO "seekerId";
ALTER TABLE "Enquiry" ADD COLUMN "viewingDate" TIMESTAMP(3);
ALTER TABLE "Enquiry" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- ---------------------------------------------------------------------------
-- FraudReport field renames (targetListingId->listingId, category->reason)
-- plus resolution tracking columns.
-- ---------------------------------------------------------------------------
ALTER TABLE "FraudReport" RENAME COLUMN "targetListingId" TO "listingId";
ALTER TABLE "FraudReport" RENAME COLUMN "category" TO "reason";
ALTER TABLE "FraudReport" ADD COLUMN "resolvedBy" TEXT,
ADD COLUMN "resolvedAt" TIMESTAMP(3);

-- ---------------------------------------------------------------------------
-- Listing extension columns.
-- ---------------------------------------------------------------------------
ALTER TABLE "Listing" ADD COLUMN "propertyType" TEXT,
ADD COLUMN "transactionType" TEXT,
ADD COLUMN "floorAreaValue" DECIMAL(12,2),
ADD COLUMN "floorAreaUnit" TEXT,
ADD COLUMN "furnished" "FurnishedStatus" NOT NULL DEFAULT 'UNFURNISHED',
ADD COLUMN "condition" "PropertyCondition" NOT NULL DEFAULT 'GOOD',
ADD COLUMN "amenities" TEXT[] NOT NULL DEFAULT '{}',
ADD COLUMN "availableFrom" TIMESTAMP(3),
ADD COLUMN "leaseDurationMonths" INTEGER,
ADD COLUMN "guestCapacity" INTEGER,
ADD COLUMN "isNewDevelopment" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "isOffPlan" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "isVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "verifiedAt" TIMESTAMP(3),
ADD COLUMN "verifiedBy" TEXT,
ADD COLUMN "expiresAt" TIMESTAMP(3),
ADD COLUMN "viewCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "enquiryCount" INTEGER NOT NULL DEFAULT 0;

-- ---------------------------------------------------------------------------
-- Notification: kind->type, payloadJson->payload with safe String->Json cast.
-- ---------------------------------------------------------------------------
ALTER TABLE "Notification" RENAME COLUMN "kind" TO "type";
ALTER TABLE "Notification" RENAME COLUMN "payloadJson" TO "payload";
ALTER TABLE "Notification" ALTER COLUMN "payload" TYPE JSONB USING (
  CASE
    WHEN "payload" IS NULL THEN NULL
    WHEN btrim("payload") = '' THEN NULL
    ELSE "payload"::jsonb
  END
);
ALTER TABLE "Notification" ALTER COLUMN "payload" DROP NOT NULL;
ALTER TABLE "Notification" ADD COLUMN "channel" "NotificationChannel" NOT NULL DEFAULT 'IN_APP',
ADD COLUMN "sentAt" TIMESTAMP(3),
ADD COLUMN "failedAt" TIMESTAMP(3);

-- ---------------------------------------------------------------------------
-- SavedSearch: criteriaJson->criteria (String->Json, safe cast with '{}' fallback
-- so the NOT NULL constraint holds for blank legacy payloads), plus alert fields.
-- ---------------------------------------------------------------------------
ALTER TABLE "SavedSearch" RENAME COLUMN "criteriaJson" TO "criteria";
ALTER TABLE "SavedSearch" ALTER COLUMN "criteria" TYPE JSONB USING (
  CASE
    WHEN "criteria" IS NULL THEN '{}'::jsonb
    WHEN btrim("criteria") = '' THEN '{}'::jsonb
    ELSE "criteria"::jsonb
  END
);
ALTER TABLE "SavedSearch" ADD COLUMN "name" TEXT,
ADD COLUMN "alertEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "lastAlertAt" TIMESTAMP(3),
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- ---------------------------------------------------------------------------
-- Session: refresh-token rotation support. refreshToken is NOT NULL + UNIQUE,
-- so legacy rows are backfilled with a unique sentinel before constraints land.
-- ---------------------------------------------------------------------------
ALTER TABLE "Session" ADD COLUMN "refreshToken" TEXT,
ADD COLUMN "deviceInfo" TEXT,
ADD COLUMN "ipAddress" TEXT;
UPDATE "Session" SET "refreshToken" = 'pending-migration/' || "id" WHERE "refreshToken" IS NULL;
ALTER TABLE "Session" ALTER COLUMN "refreshToken" SET NOT NULL;

-- Subscription / SubscriptionPackage extension columns.
ALTER TABLE "Subscription" ADD COLUMN "cancelledAt" TIMESTAMP(3);
ALTER TABLE "SubscriptionPackage" ADD COLUMN "features" JSONB;
ALTER TABLE "SubscriptionPackage" ALTER COLUMN "priceKes" SET DATA TYPE DECIMAL(12,2);

-- User extension columns (role default SEEKER is safe: enum values are new
-- types created in this migration, not labels added to an existing enum).
ALTER TABLE "User" ADD COLUMN "mfaEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "mfaSecret" TEXT,
ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'SEEKER',
ADD COLUMN "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
ADD COLUMN "packageId" TEXT;

-- ---------------------------------------------------------------------------
-- VerificationDocument: ownerId->userId and byteSize->sizeBytes renames.
-- sizeBytes backfill uses 0 (unknown) so the NOT NULL constraint can land.
-- status defaults to SUBMITTED (enum value added in the previous migration).
-- ---------------------------------------------------------------------------
ALTER TABLE "VerificationDocument" RENAME COLUMN "ownerId" TO "userId";
ALTER TABLE "VerificationDocument" RENAME COLUMN "byteSize" TO "sizeBytes";
UPDATE "VerificationDocument" SET "sizeBytes" = 0 WHERE "sizeBytes" IS NULL;
ALTER TABLE "VerificationDocument" ALTER COLUMN "sizeBytes" SET NOT NULL;
ALTER TABLE "VerificationDocument" ADD COLUMN "status" "VerificationStatus" NOT NULL DEFAULT 'SUBMITTED',
ADD COLUMN "reviewedBy" TEXT,
ADD COLUMN "reviewedAt" TIMESTAMP(3),
ADD COLUMN "reviewNote" TEXT;

-- ---------------------------------------------------------------------------
-- New tables
-- ---------------------------------------------------------------------------

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL,
    "providerRef" TEXT NOT NULL,
    "amountKes" DECIMAL(12,2) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "webhookPayload" JSONB,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnquiryMessage" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EnquiryMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicket" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "TicketPriority" NOT NULL DEFAULT 'NORMAL',
    "assignedTo" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketMessage" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "isInternal" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Location" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" "LocationLevel" NOT NULL,
    "parentId" TEXT,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
CREATE UNIQUE INDEX "Payment_providerRef_key" ON "Payment"("providerRef");
CREATE INDEX "Payment_subscriptionId_idx" ON "Payment"("subscriptionId");
CREATE INDEX "EnquiryMessage_enquiryId_idx" ON "EnquiryMessage"("enquiryId");
CREATE INDEX "SupportTicket_userId_idx" ON "SupportTicket"("userId");
CREATE INDEX "SupportTicket_status_idx" ON "SupportTicket"("status");
CREATE INDEX "TicketMessage_ticketId_idx" ON "TicketMessage"("ticketId");
CREATE UNIQUE INDEX "Location_slug_key" ON "Location"("slug");
CREATE INDEX "Location_parentId_idx" ON "Location"("parentId");
CREATE INDEX "Location_level_idx" ON "Location"("level");
CREATE INDEX "AuditEvent_actorId_idx" ON "AuditEvent"("actorId");
CREATE INDEX "AuditEvent_targetType_targetId_idx" ON "AuditEvent"("targetType", "targetId");
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");
CREATE INDEX "Enquiry_listingId_idx" ON "Enquiry"("listingId");
CREATE INDEX "Enquiry_seekerId_idx" ON "Enquiry"("seekerId");
CREATE INDEX "FraudReport_listingId_idx" ON "FraudReport"("listingId");
CREATE INDEX "FraudReport_targetUserId_idx" ON "FraudReport"("targetUserId");
CREATE INDEX "ListingImage_listingId_sortOrder_idx" ON "ListingImage"("listingId", "sortOrder");
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");
CREATE INDEX "SavedSearch_userId_idx" ON "SavedSearch"("userId");
CREATE UNIQUE INDEX "Session_refreshToken_key" ON "Session"("refreshToken");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Subscription_userId_idx" ON "Subscription"("userId");
CREATE UNIQUE INDEX "SubscriptionPackage_name_key" ON "SubscriptionPackage"("name");
CREATE INDEX "VerificationDocument_userId_idx" ON "VerificationDocument"("userId");

-- ---------------------------------------------------------------------------
-- Foreign keys
-- ---------------------------------------------------------------------------
ALTER TABLE "User" ADD CONSTRAINT "User_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "SubscriptionPackage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "VerificationDocument" ADD CONSTRAINT "VerificationDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_seekerId_fkey" FOREIGN KEY ("seekerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "EnquiryMessage" ADD CONSTRAINT "EnquiryMessage_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FraudReport" ADD CONSTRAINT "FraudReport_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "TicketMessage" ADD CONSTRAINT "TicketMessage_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Location" ADD CONSTRAINT "Location_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Transitional defaults used to land NOT NULL columns on tables that may hold
-- rows are now removed so the live schema matches schema.prisma exactly
-- (Prisma manages these values client-side via @updatedAt / required lists).
ALTER TABLE "Enquiry" ALTER COLUMN "updatedAt" DROP DEFAULT;
ALTER TABLE "Listing" ALTER COLUMN "amenities" DROP DEFAULT;
ALTER TABLE "SavedSearch" ALTER COLUMN "updatedAt" DROP DEFAULT;
ALTER TABLE "SupportTicket" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- DropEnum: ImageKind is fully replaced by MediaType now that ListingImage.type
-- has been migrated (BUNDLED_ASSET/UPLOADED rows remapped to PHOTO above).
DROP TYPE "ImageKind";
