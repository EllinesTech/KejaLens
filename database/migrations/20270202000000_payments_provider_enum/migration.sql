-- Payments provider architecture, part 1: enum additions only.
-- Kept separate from the table/column migration because PostgreSQL does not
-- allow newly added enum values (ALTER TYPE ... ADD VALUE) to be *used* inside
-- the same transaction that adds them.
-- Additive only: legacy PaymentProvider labels (MPESA, PAYSTACK, MANUAL,
-- STRIPE) are retained so historical Payment rows keep validating.
ALTER TYPE "PaymentProvider" ADD VALUE 'PAYPAL';
ALTER TYPE "PaymentProvider" ADD VALUE 'POCHI';
ALTER TYPE "PaymentProvider" ADD VALUE 'EQUITY';
-- PaymentStatus gains the expired state (Paystack abandoned/expired flows).
ALTER TYPE "PaymentStatus" ADD VALUE 'EXPIRED';
