-- Add sub_area column to Listing table (nullable text).
-- county, latitude, and longitude already exist from the initial migration.
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "sub_area" TEXT;
