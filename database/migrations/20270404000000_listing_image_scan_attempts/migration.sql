-- Listing media scan retry bounding: track consecutive scan attempts so the
-- retry sweep can stop re-scanning rows that ClamAV can never resolve, and add
-- an explicit disposition for objects above the streaming scan size cap.
-- AddEnumValue
ALTER TYPE "DocumentScanStatus" ADD VALUE 'SKIPPED_TOO_LARGE';
-- AlterTable
ALTER TABLE "ListingImage" ADD COLUMN     "scanAttempts" INTEGER NOT NULL DEFAULT 0;
-- CreateIndex
CREATE INDEX "ListingImage_scanStatus_idx" ON "ListingImage"("scanStatus");
