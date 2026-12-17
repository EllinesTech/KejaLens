import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ListingQueryDto } from './dto/listing-query.dto';
import { ListingEntity } from './entities/listing.entity';

@Injectable()
export class ListingsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(_query: ListingQueryDto): ListingEntity[] {
    // DB calls will be implemented in a later step
    return [];
  }

  findOne(_slug: string): ListingEntity | null {
    // DB calls will be implemented in a later step
    return null;
  }
}
