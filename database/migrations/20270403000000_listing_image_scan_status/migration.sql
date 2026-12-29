-- Listing media ClamAV scanning: track the scan outcome per uploaded image.
-- Reuses the existing DocumentScanStatus enum (PENDING/CLEAN/INFECTED/FAILED);
-- additive-only — no existing column or row is altered or dropped.
-- AlterTable
ALTER TABLE "ListingImage" ADD COLUMN     "scanStatus" "DocumentScanStatus" NOT NULL DEFAULT 'PENDING';
