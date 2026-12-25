-- AddColumn: emailVerifyTokenHash, emailVerifyTokenExpiresAt, emailVerifyLastSentAt on User
-- Migration: add_email_verify_token
-- Applied via prisma db push; recorded here for history.

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifyTokenHash"      TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifyTokenExpiresAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifyLastSentAt"     TIMESTAMP(3);
