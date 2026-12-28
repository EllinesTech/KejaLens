-- Phase 2: private document storage (FEAT-001)
-- Additive-only migration: new StorageBackend enum plus VerificationDocument
-- routing/replacement columns. No existing column or row is altered or dropped.

-- CreateType
CREATE TYPE "StorageBackend" AS ENUM ('FILESYSTEM', 'R2_PRIVATE');

-- AlterTable
ALTER TABLE "VerificationDocument" ADD COLUMN     "storageBackend" "StorageBackend" NOT NULL DEFAULT 'FILESYSTEM';
ALTER TABLE "VerificationDocument" ADD COLUMN     "supersededAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "VerificationDocument_storageBackend_idx" ON "VerificationDocument"("storageBackend");
