-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'VERIFICATION_OFFICER';

-- AlterTable
ALTER TABLE "VerificationDocument"
  ADD COLUMN "documentType"   TEXT,
  ADD COLUMN "documentNumber" TEXT,
  ADD COLUMN "issuedBy"       TEXT,
  ADD COLUMN "validUntil"     TIMESTAMP(3);
