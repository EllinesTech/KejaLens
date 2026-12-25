import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { LocationLevel } from '@prisma/client';

export interface LocationNode {
  id: string;
  slug: string;
  name: string;
  level: LocationLevel;
  parentId: string | null;
  latitude: number | null;
  longitude: number | null;
  children?: LocationNode[];
}

@Injectable()
export class LocationsService {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Return all locations for a given country slug, optionally filtered by level.
   * country defaults to 'kenya'.
   */
  async getLocations(country = 'kenya', level?: LocationLevel): Promise<LocationNode[]> {
    const root = await this.db.location.findUnique({ where: { slug: country } });
    if (!root) return [];

    const where: Record<string, unknown> = {};
    if (level) {
      where.level = level;
    } else {
      // Exclude the country root itself; return counties + towns
      where.level = { in: ['COUNTY', 'SUB_COUNTY', 'TOWN', 'NEIGHBOURHOOD'] as LocationLevel[] };
    }

    // Find all descendants of this country
    const rows = await this.db.location.findMany({
      where: {
        ...where,
        OR: [
          { parentId: root.id },
          { parent: { parentId: root.id } },
          { parent: { parent: { parentId: root.id } } },
        ],
      },
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
    });

    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      level: r.level,
      parentId: r.parentId,
      latitude: r.latitude !== null ? Number(r.latitude) : null,
      longitude: r.longitude !== null ? Number(r.longitude) : null,
    }));
  }

  /** Return all counties for a country. */
  getCounties(country = 'kenya'): Promise<LocationNode[]> {
    return this.getLocations(country, 'COUNTY');
  }

  /** Return all towns for a country. */
  getTowns(country = 'kenya'): Promise<LocationNode[]> {
    return this.getLocations(country, 'TOWN');
  }
}
