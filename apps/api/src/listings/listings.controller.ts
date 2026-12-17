import { Controller, Get, Param, Query } from '@nestjs/common';
import { ListingQueryDto } from './dto/listing-query.dto';
import { ListingEntity } from './entities/listing.entity';
import { ListingsService } from './listings.service';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Get()
  findAll(@Query() query: ListingQueryDto): ListingEntity[] {
    return this.listingsService.findAll(query);
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string): ListingEntity | null {
    return this.listingsService.findOne(slug);
  }
}
