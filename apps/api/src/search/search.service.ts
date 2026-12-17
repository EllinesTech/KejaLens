import { Injectable, Logger } from '@nestjs/common';
import { MeiliSearch } from 'meilisearch';
import { env } from '../config/env';
import { ListingDocument } from './listing-document.mapper';

const LISTINGS_INDEX_UID = 'listings';

const LISTINGS_SEARCHABLE_ATTRIBUTES = ['title', 'description', 'county', 'locality', 'addressLabel'];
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

  /** Searches published listings; returns raw Meilisearch hits. */
  async searchListings(
    query: string,
    opts: { limit: number; offset: number },
  ): Promise<Record<string, unknown>[]> {
    await this.ensureListingIndex();
    const result = await this.client.index(LISTINGS_INDEX_UID).search(query, {
      filter: 'status = PUBLISHED',
      limit: opts.limit,
      offset: opts.offset,
    });
    return result.hits as Record<string, unknown>[];
  }
}
