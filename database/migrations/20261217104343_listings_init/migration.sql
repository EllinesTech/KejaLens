-- Defensive: ensure PostGIS exists on fresh containers (e.g. CI) before the geography column below.
CREATE EXTENSION IF NOT EXISTS postgis;

-- Defensive: ensure PostGIS is available before creating the geography column
-- below. Harmless locally (extension already enabled) and makes the migration
-- self-contained on a fresh PostGIS container (e.g. CI).
CREATE EXTENSION IF NOT EXISTS postgis;

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'DELETED');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'PAUSED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PropertyCategory" AS ENUM ('RENTAL', 'SALE', 'LAND', 'COMMERCIAL', 'SHORT_STAY', 'DEVELOPMENT');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT,
    "status" "UserStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Listing" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "PropertyCategory" NOT NULL,
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "priceAmount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'KES',
    "county" TEXT NOT NULL,
    "locality" TEXT NOT NULL,
    "addressLabel" TEXT,
    "bedrooms" INTEGER,
    "bathrooms" INTEGER,
    "landSizeValue" DECIMAL(12,2),
    "landSizeUnit" TEXT,
    "advertiserId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "location" geography(Point,4326),

    CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Listing_slug_key" ON "Listing"("slug");

-- CreateIndex
CREATE INDEX "Listing_status_category_county_idx" ON "Listing"("status", "category", "county");

-- CreateIndex
CREATE INDEX "Listing_advertiserId_idx" ON "Listing"("advertiserId");

-- AddForeignKey
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_advertiserId_fkey" FOREIGN KEY ("advertiserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateIndex (hand-finished): GiST index on the PostGIS geography column to
-- back proximity queries (ST_DWithin) and KNN (<->) ordering on Listing.location.
CREATE INDEX IF NOT EXISTS "listing_location_gist" ON "Listing" USING GIST ("location");


-- Spatial index: GiST over the geography(Point,4326) location column maintained via raw SQL.
CREATE INDEX IF NOT EXISTS "listing_location_gist" ON "Listing" USING GIST (location);
