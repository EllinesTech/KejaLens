import { ForbiddenException, Injectable, Logger, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Listing, ListingImage, ListingStatus, Prisma, PropertyCategory } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { SearchService } from '../search/search.service';
import { AuditService } from '../common/audit.service';
import { MailService } from '../common/mail.service';
import { NotificationService } from '../notifications/notification.service';
import { R2Service, FALLBACK_COVER_IMAGE } from '../storage/r2.service';
import { scanStream, StreamScanResult } from '../storage/clamav-client';
import { toListingDocument } from '../search/listing-document.mapper';
import {
  CreateListingBody,
  ListListingsQuery,
  SearchListingsQuery,
  UpdateListingBody,
} from './listings.dto';

const SEED_ADVERTISER_EMAIL = 'seed@kejalens.internal';

const RADIUS_CANDIDATE_CAP = 1000;

/**
 * Retry budget for listing-media ClamAV scans. Once a row has accumulated this
 * many consecutive unsuccessful attempts, the sweep stops retrying and purges
 * the object and row so unscannable media cannot stay publicly fetchable.
 */
const MAX_SCAN_ATTEMPTS = 5;

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || 'listing'}-${suffix}`;
}

/** Hydrated listing row: authoritative DB fields plus its cover photo. */
type HydratedListingRow = Prisma.ListingGetPayload<{
  include: {
    images: {
      where: { type: 'PHOTO'; scanStatus: 'CLEAN' };
      orderBy: { sortOrder: 'asc' };
      take: number;
    };
  };
}>;

/** Listing with all associated images, ordered for the detail/gallery page. */
export type ListingWithImages = Listing & { images: ListingImage[] };

/** Listing row plus its resolved cover image URL, for card/grid rendering. */
export type ListingWithCover = Listing & { imageUrl: string };

/** Search hit shape returned by the public search endpoint. */
export interface SearchListingHit {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: string;
  priceAmount: string;
  currency: string;
  county: string;
  locality: string;
  subArea: string | null;
  propertyType: string | null;
  transactionType: string | null;
  furnished: string | null;
  condition: string | null;
  amenities: string[];
  bedrooms: number | null;
  bathrooms: number | null;
  floorAreaValue: string | null;
  floorAreaUnit: string | null;
  landSizeValue: string | null;
  landSizeUnit: string | null;
  isVerified: boolean;
  isNewDevelopment: boolean;
  advertiserType: 'OWNER' | 'AGENT';
  imageUrl: string;
  publishedAt: string | null;
}

export interface SearchListingsResult {
  q: string;
  sort: string;
  page: number;
  pageSize: number;
  /** Reconciled total (Meilisearch estimate adjusted for hydration drop-off). */
  total: number;
  /** Raw Meilisearch estimate, exposed for UI display. */
  estimatedTotalHits: number;
  hits: SearchListingHit[];
}

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly searchService: SearchService,
    private readonly audit: AuditService,
    private readonly mail: MailService,
    private readonly notifications: NotificationService,
    private readonly r2: R2Service,
  ) {}

  async findAll(query: ListListingsQuery): Promise<ListingWithCover[]> {
    let rows: Listing[];
    if (query.lat !== undefined && query.lng !== undefined) {
      const { lat, lng, radiusKm, page, pageSize } = query;
      const offset = (page - 1) * pageSize;
      // PostGIS geography proximity: filter by ST_DWithin, order by KNN distance.
      // Always tagged-template parameters — never string concatenation.
      rows = await this.prisma.$queryRaw<Listing[]>`
        SELECT * FROM "Listing"
        WHERE status = 'PUBLISHED'
          AND ST_DWithin(
            location,
            ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
            ${radiusKm} * 1000
          )
        ORDER BY location <-> ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
        LIMIT ${pageSize}
        OFFSET ${offset}`;
    } else {
      const where: Prisma.ListingWhereInput = { status: 'PUBLISHED' };
      if (query.category) {
        where.category = query.category;
      }
      if (query.county) {
        where.county = { contains: query.county, mode: 'insensitive' };
      }
      if (query.bedrooms !== undefined) {
        where.bedrooms = { gte: query.bedrooms };
      }

      rows = await this.prisma.listing.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: 'desc' },
      });
    }
    return this.hydrateCoverUrls(rows);
  }

  /**
   * Attach a resolved cover URL (imageUrl) to each listing row so consumers of
   * the plain list endpoint (e.g. the detail page's similar-properties rail)
   * receive a full public URL instead of a raw storage key. Prefer a stored
   * urlOrPath; fall back to resolving the bare storageKey.
   */
  private async hydrateCoverUrls(rows: Listing[]): Promise<ListingWithCover[]> {
    if (rows.length === 0) return [];
    // One cover per listing: the lowest-sort PHOTO, picked from an ascending list.
    // Only ClamAV-CLEAN media may surface as a public cover; unscanned or
    // failed-scan rows fall back to the placeholder cover image.
    const covers = await this.prisma.listingImage.findMany({
      where: {
        listingId: { in: rows.map((row) => row.id) },
        type: 'PHOTO',
        scanStatus: 'CLEAN',
      },
      orderBy: { sortOrder: 'asc' },
      select: { listingId: true, urlOrPath: true, storageKey: true },
    });
    const coverByListing = new Map<
      string,
      { urlOrPath: string | null; storageKey: string }
    >();
    for (const cover of covers) {
      if (!coverByListing.has(cover.listingId)) coverByListing.set(cover.listingId, cover);
    }
    return rows.map((row) => {
      const cover = coverByListing.get(row.id);
      const rawRef = cover?.urlOrPath ?? cover?.storageKey ?? null;
      const imageUrl = rawRef
        ? this.r2.resolvePublicImageUrl(rawRef, FALLBACK_COVER_IMAGE)
        : FALLBACK_COVER_IMAGE;
      return { ...row, imageUrl };
    });
  }

  async findOneById(id: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) {
      throw new NotFoundException(`Listing ${id} not found`);
    }
    return listing;
  }

  async findOneBySlug(slug: string): Promise<ListingWithImages> {
    const listing = await this.prisma.listing.findUnique({
      where: { slug },
      // Gallery only exposes ClamAV-CLEAN media; anything still PENDING or
      // FAILED stays hidden until the scan sweep resolves it.
      include: { images: { where: { scanStatus: 'CLEAN' }, orderBy: { sortOrder: 'asc' } } },
    });
    if (!listing || listing.status !== 'PUBLISHED') {
      throw new NotFoundException(`Listing with slug "${slug}" not found`);
    }
    // Resolve every image URL so the gallery receives full public URLs.
    const images = listing.images.map((img) => ({
      ...img,
      urlOrPath: img.urlOrPath
        ? img.urlOrPath
        : this.r2.resolvePublicImageUrl(img.storageKey, FALLBACK_COVER_IMAGE),
    }));
    return { ...listing, images };
  }

  async findPublishedById(id: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing || listing.status !== 'PUBLISHED') {
      throw new NotFoundException(`Listing ${id} not found`);
    }
    // Strip street-level address from the public response; only county and
    // locality are exposed. The authenticated owner path (findOneById) keeps it.
    return { ...listing, addressLabel: null };
  }

  async createEnquiry(
    listingId: string,
    body: { message: string; senderEmail: string; senderPhone?: string; seekerId?: string },
  ) {
    // Fetch the listing to get the advertiser info for notifications
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      include: { advertiser: { select: { id: true, email: true, fullName: true } } },
    });
    if (!listing) throw new NotFoundException(`Listing ${listingId} not found`);
    // Task 8.4: reject enquiries on non-PUBLISHED listings with 422
    if (listing.status !== 'PUBLISHED') {
      throw new UnprocessableEntityException('Cannot send enquiry: listing is not active');
    }

    const enquiry = await this.prisma.enquiry.create({
      data: {
        listingId,
        senderEmail: body.senderEmail,
        senderPhone: body.senderPhone ?? null,
        message: body.message,
        status: 'OPEN',
        seekerId: body.seekerId ?? null,
      },
    });

    // Task 14.4 — NEW_ENQUIRY via NotificationService (handles all channels + retry)
    await this.notifications.dispatch({
      userId: listing.advertiserId,
      event: 'NEW_ENQUIRY',
      subject: `New enquiry for your listing: ${listing.title}`,
      body:
        `You have received a new enquiry for "${listing.title}".\n\n` +
        `From: ${body.senderEmail}\n` +
        `Message: ${body.message}`,
      data: { enquiryId: enquiry.id, listingId },
    });

    return enquiry;
  }

  // Task 5.7: owner marks a PUBLISHED listing as sold.
  async markSold(id: string, userId: string): Promise<Listing> {
    const existing = await this.prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Listing ${id} not found`);
    }
    if (existing.advertiserId !== userId) {
      throw new ForbiddenException(`Listing ${id} not found`);
    }
    if (existing.status !== 'PUBLISHED') {
      throw new UnprocessableEntityException('Only PUBLISHED listings can be marked sold');
    }
    const listing = await this.prisma.listing.update({
      where: { id },
      data: { status: 'SOLD' as ListingStatus },
    });
    await this.syncListingSearchDocument(listing);
    await this.audit.log({ action: 'LISTING_SOLD', entityType: 'Listing', entityId: id, actorUserId: userId });
    return listing;
  }

  // Task 5.8: owner marks a PUBLISHED rental listing as let.
  async markLet(id: string, userId: string): Promise<Listing> {
    const existing = await this.prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Listing ${id} not found`);
    }
    if (existing.advertiserId !== userId) {
      throw new ForbiddenException(`Listing ${id} not found`);
    }
    if (existing.status !== 'PUBLISHED') {
      throw new UnprocessableEntityException('Only PUBLISHED listings can be marked sold');
    }
    const listing = await this.prisma.listing.update({
      where: { id },
      data: { status: 'LET' as ListingStatus },
    });
    await this.syncListingSearchDocument(listing);
    await this.audit.log({ action: 'LISTING_LET', entityType: 'Listing', entityId: id, actorUserId: userId });
    return listing;
  }

  // Task 5.8 (archive): owner archives a non-active listing.
  async archiveListing(id: string, userId: string): Promise<Listing> {
    const existing = await this.prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Listing ${id} not found`);
    }
    if (existing.advertiserId !== userId) {
      throw new ForbiddenException(`Listing ${id} not found`);
    }
    if (existing.status === 'PUBLISHED' || existing.status === 'SUBMITTED') {
      throw new UnprocessableEntityException('Deactivate the listing before archiving');
    }
    const listing = await this.prisma.listing.update({
      where: { id },
      data: { status: 'ARCHIVED' as ListingStatus },
    });
    // Archived listings keep no R2 media — owner-initiated archiving runs the
    // same best-effort object cleanup as admin soft-delete so the archived
    // media state never depends on which route archived the listing.
    await this.deleteListingMediaObjects(id);
    await this.audit.log({ action: 'LISTING_ARCHIVED', entityType: 'Listing', entityId: id, actorUserId: userId });
    return listing;
  }

  // Task 5.2: advertiser submits a DRAFT or REJECTED listing for review.
  async submitListing(id: string, userId: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException(`Listing ${id} not found`);
    if (listing.advertiserId !== userId) throw new ForbiddenException('Not the listing owner');
    if (!['DRAFT', 'REJECTED'].includes(listing.status)) {
      throw new UnprocessableEntityException('Only DRAFT or REJECTED listings can be submitted');
    }
    const updated = await this.prisma.listing.update({ where: { id }, data: { status: 'SUBMITTED' } });
    await this.audit.log({ action: 'listing.submitted', entityType: 'Listing', entityId: id, actorUserId: userId });
    const admins = await this.prisma.userRoleAssignment.findMany({
      where: { role: { in: ['ADMIN', 'MODERATOR'] as never[] } },
      select: { userId: true },
    });
    for (const admin of admins) {
      await this.prisma.notification.create({
        data: {
          userId: admin.userId,
          type: 'LISTING_SUBMITTED',
          payload: { listingId: id },
        },
      });
    }

    // Task 10.2: duplicate listing detection
    const priceAmount = Number(listing.priceAmount);
    const priceLow = priceAmount * 0.9;
    const priceHigh = priceAmount * 1.1;
    const duplicates = await this.prisma.listing.findMany({
      where: {
        id: { not: id },
        advertiserId: listing.advertiserId,
        county: listing.county,
        category: listing.category,
        status: { in: ['PUBLISHED', 'SUBMITTED'] },
        priceAmount: { gte: priceLow, lte: priceHigh },
      },
      select: { id: true },
    });
    if (duplicates.length > 0) {
      const suspectedDuplicateIds = duplicates.map((d) => d.id);
      await this.audit.log({
        action: 'DUPLICATE_LISTING_SUSPECTED',
        entityType: 'Listing',
        entityId: id,
        actorUserId: userId,
        detailJson: JSON.stringify({ suspectedDuplicateIds }),
      });
      for (const admin of admins) {
        await this.prisma.notification.create({
          data: {
            userId: admin.userId,
            type: 'DUPLICATE_LISTING_SUSPECTED',
            payload: { listingId: id, title: listing.title, suspectedDuplicateIds },
          },
        });
      }
    }

    // Task 10.3: suspicious price detection
    const comparableCount = await this.prisma.listing.count({
      where: {
        county: listing.county,
        category: listing.category,
        status: 'PUBLISHED',
        id: { not: id },
      },
    });
    if (comparableCount >= 5) {
      const medianRows = await this.prisma.$queryRaw<{ median: number | null }[]>`
        SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY "priceAmount") AS median
        FROM "Listing"
        WHERE county = ${listing.county}
          AND category = ${listing.category}::\"PropertyCategory\"
          AND status = 'PUBLISHED'`;
      const median = medianRows[0]?.median ? Number(medianRows[0].median) : null;
      if (median !== null && (priceAmount < median * 0.5 || priceAmount > median * 1.5)) {
        await this.audit.log({
          action: 'SUSPICIOUS_PRICE_DETECTED',
          entityType: 'Listing',
          entityId: id,
          actorUserId: userId,
          detailJson: JSON.stringify({ median, listingPrice: priceAmount }),
        });
        for (const admin of admins) {
          await this.prisma.notification.create({
            data: {
              userId: admin.userId,
              type: 'SUSPICIOUS_PRICE_DETECTED',
              payload: { listingId: id, title: listing.title, listingPrice: priceAmount, median },
            },
          });
        }
      }
    }

    await this.syncListingSearchDocument(updated);
    return updated;
  }

  // Task 5.3: admin/moderator publishes a SUBMITTED listing.
  async publishListing(id: string, adminId?: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException(`Listing ${id} not found`);
    if (listing.status !== 'SUBMITTED') throw new UnprocessableEntityException('Only SUBMITTED listings can be published');
    const updated = await this.prisma.listing.update({
      where: { id },
      data: { status: 'PUBLISHED', publishedAt: new Date() },
    });
    await this.audit.log({ action: 'listing.publish', entityType: 'Listing', entityId: id, actorUserId: adminId });
    // Task 14.4 — LISTING_APPROVED via NotificationService
    await this.notifications.dispatch({
      userId: listing.advertiserId,
      event: 'LISTING_APPROVED',
      subject: 'Your listing has been approved',
      body: `Your listing "${listing.title}" is now published and visible to buyers.`,
      data: { listingId: id },
    });

    // Task 14.4 — SAVED_SEARCH_MATCH: notify users whose saved searches match this listing
    await this.notifySavedSearchMatches(updated);

    await this.syncListingSearchDocument(updated);
    return updated;
  }

  // Task 5.4: admin/moderator rejects a SUBMITTED listing.
  async rejectListing(id: string, reason: string, adminId?: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException(`Listing ${id} not found`);
    if (listing.status !== 'SUBMITTED') throw new UnprocessableEntityException('Only SUBMITTED listings can be rejected');
    const updated = await this.prisma.listing.update({ where: { id }, data: { status: 'REJECTED' } });
    await this.audit.log({
      action: 'listing.reject',
      entityType: 'Listing',
      entityId: id,
      actorUserId: adminId,
      detailJson: JSON.stringify({ reason }),
    });
    // Task 14.4 — LISTING_REJECTED via NotificationService
    await this.notifications.dispatch({
      userId: listing.advertiserId,
      event: 'LISTING_REJECTED',
      subject: 'Your listing has been rejected',
      body: `Your listing "${listing.title}" was not approved. Reason: ${reason}`,
      data: { listingId: id, reason },
    });
    await this.syncListingSearchDocument(updated);
    return updated;
  }

  // Task 5.5: admin/moderator suspends a PUBLISHED or SUBMITTED listing.
  async suspendListing(id: string, reason: string, adminId?: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException(`Listing ${id} not found`);
    if (!['PUBLISHED', 'SUBMITTED'].includes(listing.status)) {
      throw new UnprocessableEntityException('Only PUBLISHED or SUBMITTED listings can be suspended');
    }
    const updated = await this.prisma.listing.update({ where: { id }, data: { status: 'SUSPENDED' } });
    await this.audit.log({
      action: 'listing.suspend',
      entityType: 'Listing',
      entityId: id,
      actorUserId: adminId,
      detailJson: JSON.stringify({ reason }),
    });
    await this.prisma.notification.create({
      data: {
        userId: listing.advertiserId,
        type: 'LISTING_SUSPENDED',
        payload: { listingId: id, reason },
      },
    });
    await this.syncListingSearchDocument(updated);
    return updated;
  }

  async softDelete(id: string): Promise<Listing> {
    const listing = await this.prisma.listing.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });
    await this.searchService.deleteListingDocument(listing.id);
    // Archived listings keep no R2 media: every image object is removed
    // best-effort so soft-delete never fails because of storage cleanup.
    await this.deleteListingMediaObjects(id);
    return listing;
  }

  /**
   * Best-effort R2 cleanup for every image row attached to a listing.
   * Object-deletion failures are logged and swallowed — archiving the
   * listing must succeed even when storage cleanup cannot complete.
   */
  private async deleteListingMediaObjects(listingId: string): Promise<void> {
    const images = await this.prisma.listingImage.findMany({
      where: { listingId },
      select: { storageKey: true },
    });
    const storageKeys = images.map((image) => image.storageKey);
    for (const storageKey of storageKeys) {
      try {
        await this.r2.deleteFile(storageKey);
      } catch (err: unknown) {
        this.logger.warn(
          `Failed to delete R2 object ${storageKey} for archived listing ${listingId}: ${String(err)}`,
        );
      }
    }
    if (storageKeys.length === 0) return;
    // Invalidate the Drive backup bookkeeping for the removed objects so the
    // nightly MEDIA backup and restore accounting never resurrect them.
    try {
      await this.prisma.backupFileRecord.deleteMany({ where: { storageKey: { in: storageKeys } } });
    } catch (err: unknown) {
      this.logger.warn(
        `Failed to invalidate backup records for archived listing ${listingId}: ${String(err)}`,
      );
    }
  }

  /**
   * Periodic retry sweep for listing media scans. Rows left PENDING (including
   * pre-migration rows that never had an inline scan scheduled) or FAILED
   * (ClamAV outage, unreadable object) are re-scanned, mirroring the pending
   * document handling on the verification path. Media belonging to ARCHIVED
   * listings is skipped: those objects were already removed at archive time.
   *
   * Bounded retries: rows whose consecutive scan attempts have reached
   * MAX_SCAN_ATTEMPTS are purged (object + row + backup bookkeeping) instead of
   * being re-fetched forever, so an unscannable object cannot keep the sweep
   * streaming it twice an hour indefinitely. SKIPPED_TOO_LARGE rows are never
   * selected here — oversized objects are never re-buffered by the sweep.
   */
  @Cron('*/30 * * * *')
  async retryPendingMediaScans(): Promise<void> {
    const exhausted = await this.prisma.listingImage.findMany({
      where: {
        scanStatus: { in: ['PENDING', 'FAILED'] },
        scanAttempts: { gte: MAX_SCAN_ATTEMPTS },
        listing: { status: { not: 'ARCHIVED' } },
      },
      select: { id: true, storageKey: true },
    });
    for (const image of exhausted) {
      await this.purgeMediaRow(image.id, image.storageKey, 'LISTING_MEDIA_SCAN_ABANDONED');
    }

    const pending = await this.prisma.listingImage.findMany({
      where: {
        scanStatus: { in: ['PENDING', 'FAILED'] },
        scanAttempts: { lt: MAX_SCAN_ATTEMPTS },
        listing: { status: { not: 'ARCHIVED' } },
      },
      select: { id: true, storageKey: true },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
    for (const image of pending) {
      try {
        await this.scanListingMedia(image.id, image.storageKey);
      } catch (err: unknown) {
        this.logger.warn(
          `Media scan retry failed for ${image.storageKey}: ${String(err)}`,
        );
      }
    }
    if (exhausted.length > 0) {
      this.logger.warn(`Purged ${exhausted.length} unscannable listing media row(s) after retry exhaustion`);
    }
    if (pending.length > 0) {
      this.logger.log(`Re-scanned ${pending.length} pending/failed listing media row(s)`);
    }
  }

  /**
   * ClamAV scan of a confirmed listing media object, streamed chunk-by-chunk
   * so video-sized uploads are never buffered whole in memory.
   *
   * CLEAN marks the image row CLEAN. INFECTED removes the R2 object and the
   * ListingImage row so infected media is never served. Any scan or read
   * failure flags the row FAILED (retryable, attempt-counted) — an
   * unavailable ClamAV daemon must not block or undo a confirmed upload — and
   * once the attempt budget is spent the row receives the infected treatment
   * so unscannable media cannot stay publicly fetchable forever. Objects
   * larger than CLAMAV_MAX_SCAN_BYTES are flagged SKIPPED_TOO_LARGE: they are
   * never re-scanned by the sweep and never surface through CLEAN-gated reads.
   */
  async scanListingMedia(imageId: string, storageKey: string): Promise<void> {
    const image = await this.prisma.listingImage.findUnique({
      where: { id: imageId },
      select: { scanAttempts: true },
    });
    // Row already purged (infected, abandoned, or listing archived) — nothing to do.
    if (!image) return;
    const attempts = image.scanAttempts + 1;

    let opened: { stream: AsyncIterable<Buffer | Uint8Array>; destroy?: () => void };
    try {
      opened = await this.r2.openObjectStream(storageKey);
    } catch (err: unknown) {
      this.logger.warn(
        `ClamAV scan skipped for ${storageKey}: object could not be read (${String(err)})`,
      );
      await this.recordScanOutcome(imageId, 'FAILED', attempts);
      return;
    }

    let result: StreamScanResult;
    try {
      result = await scanStream(opened.stream);
    } catch (err: unknown) {
      this.logger.warn(`ClamAV scan errored for ${storageKey}: ${String(err)}`);
      result = 'FAILED';
    } finally {
      // Release the R2 response body whether the scan completed, aborted at
      // the size cap, or threw.
      opened.destroy?.();
    }

    if (result === 'INFECTED') {
      await this.purgeMediaRow(imageId, storageKey, 'LISTING_MEDIA_INFECTED');
      return;
    }

    if (result === 'SKIPPED_TOO_LARGE') {
      this.logger.warn(
        `Media object ${storageKey} exceeds the streaming scan size cap — flagged SKIPPED_TOO_LARGE and left unserved until resolved`,
      );
      await this.recordScanOutcome(imageId, 'SKIPPED_TOO_LARGE', attempts);
      return;
    }

    if (result === 'FAILED') {
      if (attempts >= MAX_SCAN_ATTEMPTS) {
        this.logger.warn(
          `Media scan retry budget exhausted for ${storageKey} — purging object and row`,
        );
        await this.purgeMediaRow(imageId, storageKey, 'LISTING_MEDIA_SCAN_ABANDONED');
        return;
      }
      await this.recordScanOutcome(imageId, 'FAILED', attempts);
      return;
    }

    await this.recordScanOutcome(imageId, 'CLEAN', 0);
  }

  /**
   * Remove a media object that must never be served: delete the R2 object and
   * the ListingImage row best-effort, invalidate the Drive backup
   * bookkeeping for the storage key, and audit the removal under the given
   * action. Cleanup failures are logged and swallowed.
   */
  private async purgeMediaRow(
    imageId: string,
    storageKey: string,
    action: 'LISTING_MEDIA_INFECTED' | 'LISTING_MEDIA_SCAN_ABANDONED',
  ): Promise<void> {
    try {
      await this.r2.deleteFile(storageKey);
    } catch (err: unknown) {
      this.logger.warn(
        `Failed to delete R2 object ${storageKey}: ${String(err)}`,
      );
    }
    try {
      await this.prisma.listingImage.delete({ where: { id: imageId } });
    } catch (err: unknown) {
      this.logger.warn(`Failed to delete media row ${imageId}: ${String(err)}`);
    }
    // The nightly MEDIA backup may have already copied the object to Drive;
    // invalidate its bookkeeping so the copy is never restored.
    try {
      await this.prisma.backupFileRecord.deleteMany({ where: { storageKey } });
    } catch (err: unknown) {
      this.logger.warn(
        `Failed to invalidate backup record for media ${storageKey}: ${String(err)}`,
      );
    }
    await this.audit.log({
      action,
      entityType: 'ListingImage',
      entityId: imageId,
      detailJson: JSON.stringify({ storageKey }),
    });
  }

  private async recordScanOutcome(
    imageId: string,
    scanStatus: 'CLEAN' | 'FAILED' | 'SKIPPED_TOO_LARGE',
    scanAttempts: number,
  ): Promise<void> {
    try {
      await this.prisma.listingImage.update({
        where: { id: imageId },
        data: { scanStatus, scanAttempts },
      });
    } catch (err: unknown) {
      this.logger.warn(
        `Failed to record scan status ${scanStatus} for media ${imageId}: ${String(err)}`,
      );
    }
  }

  async create(body: CreateListingBody, advertiserId: string): Promise<Listing> {
    const sub = await this.prisma.subscription.findFirst({
      where: { userId: advertiserId, status: 'ACTIVE' },
      include: { package: true },
    });
    if (sub?.package) {
      const count = await this.prisma.listing.count({
        where: { advertiserId, status: { in: ['DRAFT', 'SUBMITTED', 'PUBLISHED'] } },
      });
      if (count >= sub.package.listingQuota) {
        throw new ForbiddenException('Listing limit reached for your current package');
      }
    }
    const condition = body.condition === 'NEEDS_RENOVATION' ? 'NEEDS_WORK' : body.condition;
    const listing = await this.prisma.listing.create({
      data: {
        title: body.title,
        slug: slugifyTitle(body.title),
        description: body.description,
        category: body.category as PropertyCategory,
        // Always set pending/unverified — never trust client-supplied values.
        status: 'SUBMITTED' as ListingStatus,
        isVerified: false,
        priceAmount: body.priceAmount,
        currency: body.currency,
        county: body.county,
        locality: body.locality ?? body.county,
        addressLabel: body.addressLabel ?? null,
        bedrooms: body.bedrooms ?? null,
        bathrooms: body.bathrooms ?? null,
        amenities: body.amenities ?? [],
        propertyType: body.propertyType ?? null,
        transactionType: body.transactionType ?? null,
        floorAreaValue: body.floorAreaValue ?? null,
        floorAreaUnit: body.floorAreaUnit ?? null,
        furnished: (body.furnishedStatus as any) ?? undefined,
        condition: (condition as any) ?? undefined,
        availableFrom: body.availableFrom ? new Date(body.availableFrom) : null,
        leaseDurationMonths: body.leaseDurationMonths ?? null,
        guestCapacity: body.guestCapacity ?? null,
        isNewDevelopment: body.isNewDevelopment ?? false,
        isOffPlan: body.isOffPlan ?? false,
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        advertiserId,
      },
    });

    if (body.latitude !== undefined && body.longitude !== undefined) {
      await this.setLocation(listing.id, body.longitude, body.latitude);
    }
    await this.syncListingSearchDocument(listing);
    return listing;
  }

  async update(id: string, body: UpdateListingBody, actor: { userId: string; roles: string[] }): Promise<Listing> {
    const existing = await this.prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Listing ${id} not found`);
    }

    // DEF-001: mandatory ownership authorisation.
    // Only the listing owner, ADMIN, or SUPER_ADMIN may update a listing.
    const isAdmin = actor.roles.includes('ADMIN') || actor.roles.includes('SUPER_ADMIN');
    if (!isAdmin && existing.advertiserId !== actor.userId) {
      throw new ForbiddenException('Not authorised to update this listing');
    }

    const data: Prisma.ListingUpdateInput = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.category !== undefined) data.category = body.category as PropertyCategory;
    if (body.status !== undefined) {
      data.status = body.status as ListingStatus;
      if (body.status === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
        data.publishedAt = new Date();
      }
    }
    if (body.priceAmount !== undefined) data.priceAmount = body.priceAmount;
    if (body.currency !== undefined) data.currency = body.currency;
    if (body.county !== undefined) data.county = body.county;
    if (body.locality !== undefined) data.locality = body.locality;
    if (body.addressLabel !== undefined) data.addressLabel = body.addressLabel ?? null;
    if (body.bedrooms !== undefined) data.bedrooms = body.bedrooms ?? null;
    if (body.bathrooms !== undefined) data.bathrooms = body.bathrooms ?? null;
    if (body.latitude !== undefined) data.latitude = body.latitude;
    if (body.longitude !== undefined) data.longitude = body.longitude;

    // Task 5.9: re-submit for review when content fields change on a PUBLISHED listing.
    const contentFields = [
      'title', 'description', 'priceAmount', 'category', 'transactionType',
      'bedrooms', 'bathrooms', 'county', 'locality',
    ] as const;
    const hasContentChange = contentFields.some(
      (f) => (body as Record<string, unknown>)[f] !== undefined,
    );
    let resubmitted = false;
    if (existing.status === 'PUBLISHED' && hasContentChange && body.status === undefined) {
      data.status = 'SUBMITTED' as ListingStatus;
      resubmitted = true;
    }

    const listing = await this.prisma.listing.update({ where: { id }, data });

    if (resubmitted) {
      await this.audit.log({
        action: 'LISTING_RESUBMITTED_ON_EDIT',
        entityType: 'Listing',
        entityId: id,
      });
    }

    // Task 14.4 — PRICE_CHANGE via NotificationService
    if (body.priceAmount !== undefined && String(body.priceAmount) !== String(existing.priceAmount)) {
      await this.notifications.dispatch({
        userId: existing.advertiserId,
        event: 'PRICE_CHANGE',
        subject: 'Your listing price has been updated',
        body: `The price for your listing "${existing.title}" has been updated to ${body.priceAmount} ${existing.currency}.`,
        data: { listingId: id, oldPrice: existing.priceAmount, newPrice: body.priceAmount },
      });

      // Task 21.6 — notify users who saved this property about the price change
      const savedRows = await this.prisma.savedProperty.findMany({
        where: { listingId: id },
        select: { userId: true },
      });
      for (const row of savedRows) {
        // Skip the advertiser — they already got the PRICE_CHANGE notification above
        if (row.userId === existing.advertiserId) continue;
        await this.notifications.dispatch({
          userId: row.userId,
          event: 'PRICE_CHANGE',
          subject: 'Price changed on a saved property',
          body: `The price for "${existing.title}" has changed to ${body.priceAmount} ${existing.currency}.`,
          data: { listingId: id, oldPrice: existing.priceAmount, newPrice: body.priceAmount },
        });
      }
    }

    const latitude = listing.latitude === null ? null : Number(listing.latitude);
    const longitude = listing.longitude === null ? null : Number(listing.longitude);
    const latitudeChanged = body.latitude !== undefined && body.latitude !== latitude;
    const longitudeChanged = body.longitude !== undefined && body.longitude !== longitude;
    if ((latitudeChanged || longitudeChanged) && latitude !== null && longitude !== null) {
      await this.setLocation(id, longitude, latitude);
    }

    await this.syncListingSearchDocument(listing);
    return listing;
  }

  /**
   * Public search: Meilisearch resolves the result id set (text relevance +
   * facet filters + sort); PostgreSQL hydrates every hit so status, price and
   * all display fields always come from the database, never the index alone.
   */
  async searchListings(query: SearchListingsQuery): Promise<SearchListingsResult> {
    const limit = query.pageSize;
    const offset = (query.page - 1) * query.pageSize;

    let radiusCandidateIds: string[] | undefined;
    if (query.lat !== undefined && query.lng !== undefined) {
      radiusCandidateIds = await this.findIdsWithinRadius(
        query.lat,
        query.lng,
        query.radiusKm,
      );
    }

    const searchResult = await this.searchService.searchPublicListings({
      q: query.q,
      category: query.category,
      transactionType: query.transactionType,
      propertyType: query.propertyType,
      county: query.county,
      locality: query.subArea,
      furnished: query.furnished,
      condition: query.condition,
      amenities: query.amenities,
      advertiserType: query.advertiserType,
      isVerified: query.isVerified,
      isNewDevelopment: query.isNewDevelopment,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      bedrooms: query.bedrooms,
      bathrooms: query.bathrooms,
      floorAreaMin: query.floorAreaMin,
      floorAreaMax: query.floorAreaMax,
      landSizeMin: query.landSizeMin,
      landSizeMax: query.landSizeMax,
      availableFromBefore: query.availableFrom,
      leaseDurationMonths: query.leaseDurationMonths,
      guestCapacity: query.guestCapacity,
      sort: query.sort,
      limit,
      offset,
      radiusCandidateIds,
    });

    const hitIds = searchResult.hits
      .map((hit) => String(hit.id ?? ''))
      .filter((id) => id.length > 0);

    const rows = hitIds.length
      ? await this.prisma.listing.findMany({
          where: {
            id: { in: hitIds },
            status: 'PUBLISHED',
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          include: {
            images: {
              where: { type: 'PHOTO', scanStatus: 'CLEAN' },
              orderBy: { sortOrder: 'asc' },
              take: 1,
            },
          },
        })
      : [];

    // Preserve Meilisearch relevance/sort ordering across the hydrated rows.
    const rowsById = new Map(rows.map((row) => [row.id, row]));
    const hits = hitIds
      .map((id) => rowsById.get(id))
      .filter((row): row is HydratedListingRow => row !== undefined)
      .map((row) => toSearchListingHit(row, (key) => this.r2.resolvePublicImageUrl(key, FALLBACK_COVER_IMAGE)));

    const droppedInPage = hitIds.length - rows.length;
    const total = Math.max(
      hits.length,
      searchResult.estimatedTotalHits - Math.max(0, droppedInPage),
    );

    return {
      q: query.q ?? '',
      sort: query.sort ?? 'relevant',
      page: query.page,
      pageSize: query.pageSize,
      total,
      estimatedTotalHits: searchResult.estimatedTotalHits,
      hits,
    };
  }

  @Cron('0 2 * * *')
  async expireListings(): Promise<void> {
    const now = new Date();
    const expiryWhere: Prisma.ListingWhereInput = {
      status: 'PUBLISHED',
      OR: [{ expiredAt: { lt: now } }, { expiresAt: { lt: now } }],
    };
    const expired = await this.prisma.listing.findMany({
      where: expiryWhere,
      select: { id: true, advertiserId: true },
    });
    if (expired.length === 0) return;
    await this.prisma.listing.updateMany({
      where: expiryWhere,
      data: { status: 'EXPIRED' },
    });
    await this.searchService.deleteListingDocuments(expired.map((row) => row.id));
    for (const row of expired) {
      await this.audit.log({
        action: 'listing.expired',
        entityType: 'Listing',
        entityId: row.id,
      });
      // Task 14.4 — LISTING_EXPIRY_WARNING via NotificationService
      await this.notifications.dispatch({
        userId: row.advertiserId,
        event: 'LISTING_EXPIRY_WARNING',
        subject: 'Your listing has expired',
        body: `Your listing has expired and is no longer visible. Renew your subscription to re-publish it.`,
        data: { listingId: row.id },
      });
    }
  }

  /**
   * Task 21.5 — Hourly saved-search alert job.
   * Every hour: for each SavedSearch with alertEnabled=true, find listings
   * published in the last hour that match the saved criteria, and dispatch
   * a SAVED_SEARCH_MATCH notification to the owner.
   */
  @Cron('0 * * * *')
  async hourlySavedSearchAlerts(): Promise<void> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const alertSearches = await this.prisma.savedSearch.findMany({
      where: { alertEnabled: true },
      select: { id: true, userId: true, criteria: true },
    });
    if (alertSearches.length === 0) return;

    // Fetch listings published in the last hour
    const recentListings = await this.prisma.listing.findMany({
      where: {
        status: 'PUBLISHED',
        publishedAt: { gte: oneHourAgo },
      },
      select: {
        id: true,
        title: true,
        category: true,
        transactionType: true,
        county: true,
        priceAmount: true,
      },
    });
    if (recentListings.length === 0) return;

    for (const ss of alertSearches) {
      const criteria = ss.criteria as Record<string, unknown> | null;
      if (!criteria) continue;

      const matches = recentListings.filter((listing) => {
        const categoryMatch = !criteria['category'] || criteria['category'] === listing.category;
        const transactionTypeMatch =
          !criteria['transactionType'] ||
          criteria['transactionType'] === listing.transactionType;
        const countyMatch = !criteria['county'] || criteria['county'] === listing.county;
        const minPrice =
          criteria['minPrice'] != null ? Number(criteria['minPrice']) : undefined;
        const maxPrice =
          criteria['maxPrice'] != null ? Number(criteria['maxPrice']) : undefined;
        const price = Number(listing.priceAmount);
        const priceMatch =
          (minPrice === undefined || price >= minPrice) &&
          (maxPrice === undefined || price <= maxPrice);
        return categoryMatch && transactionTypeMatch && countyMatch && priceMatch;
      });

      if (matches.length === 0) continue;

      await this.notifications.dispatch({
        userId: ss.userId,
        event: 'SAVED_SEARCH_MATCH',
        subject: `${matches.length} new listing${matches.length > 1 ? 's' : ''} match your saved search`,
        body: `${matches.length} new listing${matches.length > 1 ? 's' : ''} published in the last hour match your saved search criteria.`,
        data: { count: matches.length, listingIds: matches.map((m) => m.id) },
      });

      // Update lastAlertAt so we can track when each search last fired
      await this.prisma.savedSearch.update({
        where: { id: ss.id },
        data: { lastAlertAt: new Date() },
      });
    }
  }

  private async findIdsWithinRadius(
    lat: number,
    lng: number,
    radiusKm: number,
    cap = RADIUS_CANDIDATE_CAP,
  ): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Listing"
      WHERE status = 'PUBLISHED'
        AND ST_DWithin(
          location,
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
          ${radiusKm} * 1000
        )
      ORDER BY location <-> ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      LIMIT ${cap}`;
    return rows.map((row) => row.id);
  }

  /**
   * Keeps the Meilisearch document in step with the listing lifecycle:
   * published listings are (re)indexed via the mapper; every other status
   * (draft/review/suspended/archived/sold/let/expired) is removed so it can
   * never surface in public search.
   *
   * Lifecycle hooks for task group 5 (SUBMITTED/APPROVED/SUSPENDED/SOLD/LET/
   * EXPIRED admin/advertiser endpoints): call this same helper after each
   * status transition — publish/suspend/reinstate keep the document, the
   * terminal statuses delete it.
   */
  private async syncListingSearchDocument(listing: Listing): Promise<void> {
    if (listing.status === 'PUBLISHED') {
      await this.searchService.indexListingDocument(toListingDocument(listing));
    } else {
      await this.searchService.deleteListingDocument(listing.id);
    }
  }

  private async setLocation(id: string, longitude: number, latitude: number): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE "Listing"
      SET location = ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography
      WHERE id = ${id}`;
  }

  /**
   * Task 14.4 — SAVED_SEARCH_MATCH: when a listing is published, find all
   * saved searches with alertEnabled = true whose criteria match the listing's
   * category/county and notify those users.
   */
  private async notifySavedSearchMatches(listing: Listing): Promise<void> {
    const alertSearches = await this.prisma.savedSearch.findMany({
      where: { alertEnabled: true },
      select: { userId: true, criteria: true },
    });
    for (const ss of alertSearches) {
      const criteria = ss.criteria as Record<string, unknown> | null;
      if (!criteria) continue;
      const categoryMatch =
        !criteria['category'] || criteria['category'] === listing.category;
      const countyMatch =
        !criteria['county'] || criteria['county'] === listing.county;
      if (categoryMatch && countyMatch) {
        await this.notifications.dispatch({
          userId: ss.userId,
          event: 'SAVED_SEARCH_MATCH',
          subject: 'A new listing matches your saved search',
          body: `A new listing "${listing.title}" in ${listing.county} matches your saved search.`,
          data: { listingId: listing.id },
        });
      }
    }
  }
}

function toSearchListingHit(
  row: HydratedListingRow,
  resolveImageUrl: (key: string) => string = (key) => key,
): SearchListingHit {
  const cover = row.images[0];
  // Prefer urlOrPath (already a full URL); fall back to resolving the storageKey.
  const rawRef = cover?.urlOrPath ?? cover?.storageKey ?? null;
  const coverUrl = rawRef ? resolveImageUrl(rawRef) : FALLBACK_COVER_IMAGE;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    status: row.status,
    priceAmount: row.priceAmount.toString(),
    currency: row.currency,
    county: row.county,
    locality: row.locality,
    subArea: row.sub_area,
    propertyType: row.propertyType,
    transactionType: row.transactionType,
    furnished: row.furnished,
    condition: row.condition,
    amenities: row.amenities,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    floorAreaValue: row.floorAreaValue === null ? null : row.floorAreaValue.toString(),
    floorAreaUnit: row.floorAreaUnit,
    landSizeValue: row.landSizeValue === null ? null : row.landSizeValue.toString(),
    landSizeUnit: row.landSizeUnit,
    isVerified: row.isVerified,
    isNewDevelopment: row.isNewDevelopment,
    advertiserType: row.orgId ? 'AGENT' : 'OWNER',
    imageUrl: coverUrl,
    publishedAt: row.publishedAt === null ? null : row.publishedAt.toISOString(),
  };
}
