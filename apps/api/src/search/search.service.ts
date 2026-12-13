import { Injectable, Logger } from '@nestjs/common';
import { MeiliSearch } from 'meilisearch';
import { env } from '../config/env';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);
  private readonly client: MeiliSearch;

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
}
