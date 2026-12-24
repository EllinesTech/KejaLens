-- Dedicated PostGIS migration for Listing.location.
--
-- The geography(Point,4326) column itself already exists: it was created in
-- 20261217104343_listings_init and Prisma treats it as an Unsupported column
-- (written via raw SQL, mirroring apps/api/src/listings/listings.service.ts
-- setLocation: ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography).
-- The original GIST index "listing_location_gist" was later dropped by
-- 20261223135338_legitimacy_compliance and never recreated, so this migration
-- restores spatial indexing under the platform index name with IF NOT EXISTS
-- guards so it is safe to re-run on any environment.

-- Defensive: ensure PostGIS exists (fresh containers, CI) before touching the column.
CREATE EXTENSION IF NOT EXISTS postgis;

-- Ensure the geography column exists on environments where the init migration
-- may have run without the PostGIS extension available.
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "location" geography(Point,4326);

-- Backfill geography from latitude/longitude for rows that predate raw-SQL
-- writes (longitude first: ST_MakePoint(x, y)).
UPDATE "Listing"
SET "location" = ST_SetSRID(ST_MakePoint("longitude"::double precision, "latitude"::double precision), 4326)::geography
WHERE "location" IS NULL
  AND "latitude" IS NOT NULL
  AND "longitude" IS NOT NULL;

-- Spatial index backing ST_DWithin proximity filters and KNN (<->) ordering.
CREATE INDEX IF NOT EXISTS "Listing_location_geo_idx" ON "Listing" USING GIST ("location");
