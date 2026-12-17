import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ListingsService } from './listings.service';
import { InternalTokenGuard } from './internal-token.guard';
import {
  createListingBodySchema,
  listListingsQuerySchema,
  searchListingsQuerySchema,
  updateListingBodySchema,
} from './listings.dto';

import { z } from 'zod';

// Use three-argument ZodType so TypeScript resolves the *output* type (with defaults applied).
function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Get()
  async list(@Query() query: Record<string, string | string[] | undefined>) {
    const parsed = parseOrThrow(listListingsQuerySchema, query);
    return this.listings.findAll(parsed);
  }

  @Get('search')
  async search(@Query() query: Record<string, string | string[] | undefined>) {
    const parsed = parseOrThrow(searchListingsQuerySchema, query);
    return this.listings.searchListings(parsed);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.listings.findOneById(id);
  }

  @Post()
  @UseGuards(InternalTokenGuard)
  @HttpCode(201)
  async create(@Body() body: unknown) {
    const parsed = parseOrThrow(createListingBodySchema, body);
    return this.listings.create(parsed);
  }

  @Patch(':id')
  @UseGuards(InternalTokenGuard)
  async update(@Param('id') id: string, @Body() body: unknown) {
    const parsed = parseOrThrow(updateListingBodySchema, body);
    return this.listings.update(id, parsed);
  }
}
