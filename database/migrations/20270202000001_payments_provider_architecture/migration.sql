-- Payments provider architecture, part 2: Payment column additions, new
-- PaymentSettings / PaymentProviderConfig tables and their indexes.
-- Additive and rename-preserving only: no Payment column or row is dropped and
-- no historical transaction data is mutated destructively.
-- ---------------------------------------------------------------------------
-- Payment: customer-facing reference (KLX-<random>), provider mode,
-- verification/review/refund tracking and the idempotency claim timestamp.
-- ---------------------------------------------------------------------------
ALTER TABLE "Payment" ADD COLUMN "reference" TEXT;
-- Backfill existing rows with a unique, stable reference derived from the row
-- id so the NOT NULL + UNIQUE constraints can land without touching history.
UPDATE "Payment" SET "reference" = 'legacy-' || "id" WHERE "reference" IS NULL;
ALTER TABLE "Payment" ALTER COLUMN "reference" SET NOT NULL;
CREATE UNIQUE INDEX "Payment_reference_key" ON "Payment"("reference");
ALTER TABLE "Payment" ADD COLUMN "mode" TEXT;
ALTER TABLE "Payment" ADD COLUMN "verifiedAmountKes" DECIMAL(12, 2);
ALTER TABLE "Payment" ADD COLUMN "verifiedCurrency" TEXT;
ALTER TABLE "Payment" ADD COLUMN "customerSubmittedRef" TEXT;
ALTER TABLE "Payment" ADD COLUMN "screenshotKey" TEXT;
ALTER TABLE "Payment" ADD COLUMN "receiptUrl" TEXT;
ALTER TABLE "Payment" ADD COLUMN "refundStatus" TEXT;
ALTER TABLE "Payment" ADD COLUMN "refundedAt" TIMESTAMP(3);
ALTER TABLE "Payment" ADD COLUMN "reviewedBy" TEXT;
ALTER TABLE "Payment" ADD COLUMN "reviewedAt" TIMESTAMP(3);
ALTER TABLE "Payment" ADD COLUMN "reviewNote" TEXT;
ALTER TABLE "Payment" ADD COLUMN "processedAt" TIMESTAMP(3);
ALTER TABLE "Payment" ADD COLUMN "failureReason" TEXT;
CREATE INDEX "Payment_provider_status_idx" ON "Payment"("provider", "status");
CREATE INDEX "Payment_createdAt_idx" ON "Payment"("createdAt");
-- ---------------------------------------------------------------------------
-- PaymentSettings: singleton row (singleton = 'default') holding the primary
-- provider, test/live mode flag and manual provider instruction text.
-- ---------------------------------------------------------------------------
CREATE TABLE "PaymentSettings" (
    "singleton" TEXT NOT NULL DEFAULT 'default',
    "primaryProvider" TEXT NOT NULL DEFAULT 'PAYSTACK',
    "testMode" BOOLEAN NOT NULL DEFAULT true,
    "pochiInstructions" TEXT,
    "equityPaybill" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PaymentSettings_pkey" PRIMARY KEY ("singleton")
);
-- ---------------------------------------------------------------------------
-- PaymentProviderConfig: per-provider enabled/mode state and the encrypted
-- credentials blob (AES-256-GCM ciphertext; never serialized to clients).
-- ---------------------------------------------------------------------------
CREATE TABLE "PaymentProviderConfig" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "mode" TEXT NOT NULL DEFAULT 'TEST',
    "credentialsEncrypted" TEXT,
    "liveConfiguredAt" TIMESTAMP(3),
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PaymentProviderConfig_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PaymentProviderConfig_provider_key" ON "PaymentProviderConfig"("provider");
