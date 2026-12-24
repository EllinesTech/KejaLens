-- Platform schema extension, part 1: enum changes only.
-- Kept separate from the table/rename migration because PostgreSQL does not
-- allow newly added enum values (ALTER TYPE ... ADD VALUE) to be *used* inside
-- the same transaction that adds them. Defaults referencing 'SUBMITTED',
-- 'SEEKER', 'UNFURNISHED' etc. therefore live in the follow-up migration.

-- AlterEnum: DocumentKind gains the estate-agent registration certificate kind.
ALTER TYPE "DocumentKind" ADD VALUE 'EARB_CERTIFICATE';

-- AlterEnum: ListingStatus gains the moderation-lifecycle states.
ALTER TYPE "ListingStatus" ADD VALUE 'SUBMITTED';
ALTER TYPE "ListingStatus" ADD VALUE 'APPROVED';
ALTER TYPE "ListingStatus" ADD VALUE 'SUSPENDED';
ALTER TYPE "ListingStatus" ADD VALUE 'SOLD';
ALTER TYPE "ListingStatus" ADD VALUE 'LET';

-- AlterEnum: SubscriptionStatus gains the grace state (dunning window).
ALTER TYPE "SubscriptionStatus" ADD VALUE 'GRACE';

-- AlterEnum: VerificationStatus gains the review workflow states.
ALTER TYPE "VerificationStatus" ADD VALUE 'SUBMITTED';
ALTER TYPE "VerificationStatus" ADD VALUE 'UNDER_REVIEW';
ALTER TYPE "VerificationStatus" ADD VALUE 'ADDITIONAL_INFO_REQUIRED';
ALTER TYPE "VerificationStatus" ADD VALUE 'VERIFIED';

-- AlterEnum (value replacement): EnquiryStatus drops SENT/READ/ARCHIVED.
-- Postgres cannot remove enum labels, so the type is rebuilt. Existing rows are
-- remapped in the USING clause (data-preserving, no drop/recreate of columns):
--   SENT, READ -> OPEN
--   REPLIED    -> REPLIED
--   ARCHIVED   -> CLOSED
-- Unknown/NULL labels fall back to OPEN / NULL respectively.
BEGIN;
CREATE TYPE "EnquiryStatus_new" AS ENUM ('OPEN', 'REPLIED', 'VIEWING_ARRANGED', 'CLOSED');
ALTER TABLE "Enquiry" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Enquiry" ALTER COLUMN "status" TYPE "EnquiryStatus_new" USING (
  CASE "status"::text
    WHEN 'SENT' THEN 'OPEN'::"EnquiryStatus_new"
    WHEN 'READ' THEN 'OPEN'::"EnquiryStatus_new"
    WHEN 'REPLIED' THEN 'REPLIED'::"EnquiryStatus_new"
    WHEN 'ARCHIVED' THEN 'CLOSED'::"EnquiryStatus_new"
    ELSE 'OPEN'::"EnquiryStatus_new"
  END
);
ALTER TYPE "EnquiryStatus" RENAME TO "EnquiryStatus_old";
ALTER TYPE "EnquiryStatus_new" RENAME TO "EnquiryStatus";
DROP TYPE "EnquiryStatus_old";
ALTER TABLE "Enquiry" ALTER COLUMN "status" SET DEFAULT 'OPEN';
COMMIT;

-- DropEnum: ImageKind is replaced by MediaType in the follow-up migration.
-- It is dropped there (after the ListingImage column type change), not here,
-- because the dependent column still exists at this point.
