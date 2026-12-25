-- Add STRIPE to PaymentProvider enum
ALTER TYPE "PaymentProvider" ADD VALUE 'STRIPE';

-- Make subscriptionId nullable on Payment (payment is created before subscription is confirmed)
ALTER TABLE "Payment" ALTER COLUMN "subscriptionId" DROP NOT NULL;

-- Add userId, packageId, currency to Payment for pre-subscription tracking and history queries
ALTER TABLE "Payment" ADD COLUMN "userId" TEXT;
ALTER TABLE "Payment" ADD COLUMN "packageId" TEXT;
ALTER TABLE "Payment" ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'KES';

-- Add foreign key index on userId
CREATE INDEX "Payment_userId_idx" ON "Payment"("userId");
