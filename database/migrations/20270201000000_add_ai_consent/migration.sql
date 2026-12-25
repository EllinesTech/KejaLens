-- Migration: add aiConsent Boolean @default(false) to User model
-- Task 22.3 — Requirement 26.3

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "aiConsent" BOOLEAN NOT NULL DEFAULT false;
