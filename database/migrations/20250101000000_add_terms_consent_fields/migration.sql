-- Migration: add termsVersion and termsAcceptedAt to User model
-- Task 19.3: Record version and timestamp of Terms of Service accepted during registration

ALTER TABLE "User" ADD COLUMN "termsVersion" TEXT;
ALTER TABLE "User" ADD COLUMN "termsAcceptedAt" TIMESTAMP(3);
