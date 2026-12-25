import { Controller, Get, Query } from '@nestjs/common';
import { LocationsService } from './locations.service';

@Controller('api/v1/locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  /**
   * GET /api/v1/locations?country=KE
   * Returns all Location rows for the given country (defaults to Kenya).
   * 'KE' is the ISO 3166-1 alpha-2 code; we map it to the internal slug 'kenya'.
   */
  @Get()
  async getLocations(@Query('country') country = 'KE') {
    const slug = country.toUpperCase() === 'KE' ? 'kenya' : country.toLowerCase();
    return this.locationsService.getLocations(slug);
  }
}
