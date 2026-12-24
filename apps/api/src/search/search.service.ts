import { Injectable, Logger } from '@nestjs/common';
import { MeiliSearch } from 'meilisearch';
import { env } from '../config/env';
import { ListingDocument } from './listing-document.mapper';

const LISTINGS_INDEX_UID = 'listings';

const LISTINGS_SEARCHABLE_ATTRIBUTES = [
  'title',
  'description',
  'county',
  'locality',
  'addressLabel',
];
const LISTINGS_FILTERABLE_ATTRIBUTES = ['status', 'category', 'county', 'bedrooms', 'bathrooms'];

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);
  private readonly client: MeiliSearch;
  private listingIndexReady = false;

  constructor() {
    this.client = new MeiliSearch({
      host: env.MEILISEARCH_HOST,
      apiKey: env.MEILISEARCH_MASTER_KEY,
    });
  }

  async ping(): Promise<{ status: string; version?: string }> {
    try {
      const health = await this.client.health();
      const stats = await this.client.getVersion();
      this.logger.debug('Meilisearch ping succeeded');
      return { status: health.status, version: stats.pkgVersion };
    } catch (error) {
      this.logger.error('Meilisearch ping failed', error);
      throw error;
    }
  }

  getClient(): MeiliSearch {
    return this.client;
  }

  /**
   * Creates the listings index and applies its settings when missing.
   * Called lazily before the first index access so environments without
   * Meilisearch (unit tests, CI) stay green: failures are logged, not thrown.
   */
  async ensureListingIndex(): Promise<void> {
    if (this.listingIndexReady) {
      return;
    }
    try {
      try {
        const createTask = await this.client.createIndex(LISTINGS_INDEX_UID, { primaryKey: 'id' });
        await this.client.waitForTask(createTask.taskUid);
      } catch {
        // Index already exists — continue with settings.
      }
      const settingsTask = await this.client.index(LISTINGS_INDEX_UID).updateSettings({
        searchableAttributes: LISTINGS_SEARCHABLE_ATTRIBUTES,
        filterableAttributes: LISTINGS_FILTERABLE_ATTRIBUTES,
        sortableAttributes: LISTINGS_SORTABLE_ATTRIBUTES,
      });
      await this.client.waitForTask(settingsTask.taskUid);
      this.listingIndexReady = true;
      this.logger.log(`Meilisearch index '${LISTINGS_INDEX_UID}' is ready`);
    } catch (error) {
      this.logger.error(`Failed to ensure listings index: ${String(error)}`);
    }
  }

  /** Adds or updates one listing document (id is the primary key). */
  async indexListingDocument(doc: ListingDocument): Promise<void> {
    await this.ensureListingIndex();
    const task = await this.client.index(LISTINGS_INDEX_UID).addDocuments([doc]);
    await this.client.waitForTask(task.taskUid);
  }

  /** Deletes one listing document by id. */
  async deleteListingDocument(id: string): Promise<void> {
    await this.ensureListingIndex();
    const task = await this.client.index(LISTINGS_INDEX_UID).deleteDocument(id);
    await this.client.waitForTask(task.taskUid);
  }

  /** Batched upsert used by the admin reindex endpoint — no downtime (adds are upserts). */
  async addListingDocuments(docs: ListingDocument[]): Promise<void> {
    await this.ensureListingIndex();
    const BATCH = 200;
    for (let i = 0; i < docs.length; i += BATCH) {
      const task = await this.client
        .index(LISTINGS_INDEX_UID)
        .addDocuments(docs.slice(i, i + BATCH));
      await this.client.waitForTask(task.taskUid);
    }
  }

  /** Batched delete used by the admin reindex endpoint. */
  async deleteListingDocuments(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await this.ensureListingIndex();
    const BATCH = 500;
    for (let i = 0; i < ids.length; i += BATCH) {
      const task = await this.client
        .index(LISTINGS_INDEX_UID)
        .deleteDocuments(ids.slice(i, i + BATCH));
      await this.client.waitForTask(task.taskUid);
    }
  }

  /** Every document id currently in the listings index (paginated scan). */
  async listIndexDocumentIds(): Promise<string[]> {
    await this.ensureListingIndex();
    const PAGE = 1000;
    const ids: string[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const page = await this.client
        .index(LISTINGS_INDEX_UID)
        .getDocuments<{ id: unknown }>({ limit: PAGE, offset });
      const batch = (page.results ?? []).map((doc) => String(doc.id));
      ids.push(...batch);
      if (batch.length < PAGE) break;
    }
    return ids;
  }

  /**
   * Public search entry point. Always constrains results to PUBLISHED,
   * non-expired listings and translates structured filters/sort into
   * Meilisearch query options. Returns raw hits (hydration happens in the
   * listings service against PostgreSQL as the source of truth).
   */
  async searchPublicListings(params: PublicSearchParams): Promise<PublicSearchResult> {
    await this.ensureListingIndex();

    const filters = buildPublicFilters(params);
    if (filters === null) {
      // Empty candidate set — the radius window excluded every listing.
      return { hits: [], estimatedTotalHits: 0 };
    }

    const result = await this.client.index(LISTINGS_INDEX_UID).search(params.q ?? '', {
      filter: filters,
      sort: SORT_ATTRIBUTE_MAP[params.sort ?? 'relevant'],
      limit: params.limit,
      offset: params.offset,
    });

    return {
      hits: result.hits as Record<string, unknown>[],
      estimatedTotalHits: result.estimatedTotalHits ?? result.hits.length,
    };
  }
}

/**
 * Build the Meilisearch filter predicate list. Returns null when the search
 * can never match (empty PostGIS radius candidate set).
 */
function buildPublicFilters(params: PublicSearchParams): string[] | null {
  const now = Date.now();
  const filters: string[] = [
    'status = PUBLISHED',
    `(expiresAt IS NULL OR expiresAt > ${now})`,
  ];

  const f = params;
  if (f.category) filters.push(`category = ${meiliString(f.category)}`);
  if (f.transactionType) filters.push(`transactionType = ${meiliString(f.transactionType)}`);
  if (f.propertyType) filters.push(`propertyType = ${meiliString(f.propertyType)}`);
  if (f.county) filters.push(`county = ${meiliString(f.county)}`);
  if (f.locality) filters.push(`locality = ${meiliString(f.locality)}`);
  if (f.furnished) filters.push(`furnished = ${meiliString(f.furnished)}`);
  if (f.condition) filters.push(`condition = ${meiliString(f.condition)}`);
  for (const amenity of f.amenities ?? []) {
    if (amenity) filters.push(`amenities = ${meiliString(amenity)}`);
  }
  if (f.advertiserType) filters.push(`advertiserType = ${meiliString(f.advertiserType)}`);
  if (f.isVerified) filters.push('isVerified = true');
  if (f.isNewDevelopment) filters.push('isNewDevelopment = true');
  if (f.minPrice !== undefined) filters.push(`priceAmount >= ${f.minPrice}`);
  if (f.maxPrice !== undefined) filters.push(`priceAmount <= ${f.maxPrice}`);
  if (f.bedrooms !== undefined) filters.push(`bedrooms >= ${f.bedrooms}`);
  if (f.bathrooms !== undefined) filters.push(`bathrooms >= ${f.bathrooms}`);
  if (f.floorAreaMin !== undefined) filters.push(`floorAreaValue >= ${f.floorAreaMin}`);
  if (f.floorAreaMax !== undefined) filters.push(`floorAreaValue <= ${f.floorAreaMax}`);
  if (f.landSizeMin !== undefined) filters.push(`landSizeValue >= ${f.landSizeMin}`);
  if (f.landSizeMax !== undefined) filters.push(`landSizeValue <= ${f.landSizeMax}`);
  if (f.availableFromBefore) {
    filters.push(`availableFrom <= ${f.availableFromBefore.getTime()}`);
  }
  if (f.leaseDurationMonths !== undefined) {
    filters.push(`leaseDurationMonths >= ${f.leaseDurationMonths}`);
  }
  if (f.guestCapacity !== undefined) filters.push(`guestCapacity >= ${f.guestCapacity}`);

  if (f.radiusCandidateIds) {
    if (f.radiusCandidateIds.length === 0) return null;
    filters.push(`id IN [${f.radiusCandidateIds.map((id) => meiliString(id)).join(', ')}]`);
  }

  return filters;
}
