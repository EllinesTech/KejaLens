-- Add STRIPE to PaymentProvider enum
ALTER TYPE "PaymentProvider" ADD VALUE 'STRIPE';

-- Add COMPLETED to PaymentStatus enum
ALTER TYPE "PaymentStatus" ADD VALUE 'COMPLETED';

-- Add priceUsd to SubscriptionPackage
ALTER TABLE "SubscriptionPackage" ADD COLUMN "priceUsd" DECIMAL(12,2);

-- Make subscriptionId nullable on Payment
ALTER TABLE "Payment" ALTER COLUMN "subscriptionId" DROP NOT NULL;

-- Make amountKes nullable on Payment
ALTER TABLE "Payment" ALTER COLUMN "amountKes" DROP NOT NULL;

-- Add userId, packageId, amount, currency to Payment
ALTER TABLE "Payment" ADD COLUMN "userId" TEXT;
ALTER TABLE "Payment" ADD COLUMN "packageId" TEXT;
ALTER TABLE "Payment" ADD COLUMN "amount" DECIMAL(12,2);
ALTER TABLE "Payment" ADD COLUMN "currency" TEXT DEFAULT 'KES';

-- Add foreign key constraints
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "SubscriptionPackage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Create index on userId
CREATE INDEX "Payment_userId_idx" ON "Payment"("userId");
