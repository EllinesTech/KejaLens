-- AlterTable: add altText column to ListingImage
-- This column is already present in schema.prisma; this migration is provided
-- for environments that were created before the column was added to the schema.
ALTER TABLE "ListingImage"
  ADD COLUMN IF NOT EXISTS "altText" TEXT;
