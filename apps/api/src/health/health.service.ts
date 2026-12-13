import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SearchService } from '../search/search.service';
import { readFileSync } from 'fs';
import { join } from 'path';

export interface HealthStatus {
  status: 'ok' | 'error';
  service: string;
  version: string;
  timestamp: string;
}

export interface DbHealthStatus {
  status: 'ok' | 'error';
  latencyMs: number;
  error?: string;
}

export interface SearchHealthStatus {
  status: string;
  version?: string;
  latencyMs: number;
  error?: string;
}

function getAppVersion(): string {
  try {
    const pkg = JSON.parse(
      readFileSync(join(__dirname, '../../package.json'), 'utf-8'),
    ) as { version: string };
    return pkg.version;
  } catch {
    return '0.1.0';
  }
}

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly search: SearchService,
  ) {}

  getHealth(): HealthStatus {
    return {
      status: 'ok',
      service: 'kejalens-api',
      version: getAppVersion(),
      timestamp: new Date().toISOString(),
    };
  }

  async getDbHealth(): Promise<DbHealthStatus> {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', latencyMs: Date.now() - start };
    } catch (error) {
      return {
        status: 'error',
        latencyMs: Date.now() - start,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async getSearchHealth(): Promise<SearchHealthStatus> {
    const start = Date.now();
    try {
      const result = await this.search.ping();
      return { ...result, latencyMs: Date.now() - start };
    } catch (error) {
      return {
        status: 'error',
        latencyMs: Date.now() - start,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
