import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Logger,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { ListingsService } from './listings.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { R2Service } from '../storage/r2.service';
import { PrismaService } from '../database/prisma.service';
import {
  createListingBodySchema,
  confirmMediaBodySchema,
  enquiryBodySchema,
  listListingsQuerySchema,
  presignMediaBodySchema,
  searchListingsQuerySchema,
  updateListingBodySchema,
} from './listings.dto';
import { SessionGuard } from '../common/session.guard';
import { RateLimit } from '../common/rate-limit.decorator';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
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
  private readonly logger = new Logger(ListingsController.name);

  constructor(
    private readonly listings: ListingsService,
    private readonly subscriptions: SubscriptionsService,
    private readonly r2: R2Service,
    private readonly prisma: PrismaService,
  ) {}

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

  /** Must be before :id to avoid route conflict */
  @Get('slug/:slug')
  async findBySlug(@Param('slug') slug: string) {
    return this.listings.findOneBySlug(slug);
  }

  // Task 5.11 — media presign (must be before :id routes)
  @Post('media/presign')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async presignMedia(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const parsed = parseOrThrow(presignMediaBodySchema, body);

    const listing = await this.prisma.listing.findUnique({ where: { id: parsed.listingId } });
    if (!listing || listing.advertiserId !== req.user!.userId) {
      throw new ForbiddenException('Not authorised to upload media for this listing');
    }

    const safeFilename = parsed.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `listings/${parsed.listingId}/${Date.now()}-${safeFilename}`;
    const presignedUrl = await this.r2.getPresignedPutUrl(storageKey, parsed.mimeType, 600);

    return { presignedUrl, storageKey };
  }

  // Task 5.11 — media confirm (must be before :id routes)
  @Post('media/confirm')
  @HttpCode(201)
  @UseGuards(SessionGuard)
  async confirmMedia(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const parsed = parseOrThrow(confirmMediaBodySchema, body);

    const listing = await this.prisma.listing.findUnique({ where: { id: parsed.listingId } });
    if (!listing || listing.advertiserId !== req.user!.userId) {
      throw new ForbiddenException('Not authorised to confirm media for this listing');
    }

    const exists = await this.r2.objectExists(parsed.storageKey);
    if (!exists) {
      throw new BadRequestException('Upload not found in storage');
    }

    const isVideo = parsed.mimeType === 'video/mp4';
    const mediaType = isVideo ? 'VIDEO' : 'PHOTO';

    const media = await this.prisma.listingImage.create({
      data: {
        listingId: parsed.listingId,
        storageKey: parsed.storageKey,
        mimeType: parsed.mimeType,
        sizeBytes: parsed.sizeBytes,
        width: parsed.width ?? null,
        height: parsed.height ?? null,
        sortOrder: parsed.sortOrder ?? 0,
        type: mediaType,
        scanStatus: 'PENDING',
      },
    });

    // Resolve and store the public URL so the frontend always receives a full URL.
    let urlOrPath: string | null = null;
    try {
      urlOrPath = this.r2.resolvePublicImageUrl(parsed.storageKey);
    } catch {
      // R2_PUBLIC_BASE_URL not configured — urlOrPath stays null; the client
      // must fall back to the storageKey or a placeholder.
    }
    if (urlOrPath) {
      await this.prisma.listingImage.update({
        where: { id: media.id },
        data: { urlOrPath },
      });
    }

    // Async ClamAV scan of the confirmed object. The service fetches the R2
    // object, scans it, and deletes it (plus this DB row) when it is infected;
    // scan failures only flag the row for retry — the confirmed upload stands.
    const mediaId = media.id;
    const scannedKey = parsed.storageKey;
    void this.listings.scanListingMedia(mediaId, scannedKey).catch((err: unknown) => {
      this.logger.warn(`ClamAV media scan failed for ${scannedKey}: ${String(err)}`);
    });

    return { ...media, urlOrPath };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.listings.findOneById(id);
  }

  @Get(':id/contact')
  async getContact(@Param('id') id: string) {
    const listing = await this.listings.findPublishedById(id);
    const entitlements = await this.subscriptions.resolveEntitlements(listing);
    if (entitlements.includes('PHONE_VISIBILITY')) {
      return {
        phone: listing.contactPhone,
        whatsapp: listing.contactWhatsapp,
        entitlements,
      };
    }
    const upgradePackage = await this.subscriptions.findUpgradePackage('PHONE_VISIBILITY');
    return {
      phone: null,
      whatsapp: null,
      entitlements,
      upgradePackage,
    };
  }

  @Post(':id/enquiry')
  @HttpCode(201)
  @UseGuards(RateLimitGuard)
  @RateLimit({ window: 3600, max: 3, keyFn: (req) => req.ip ?? 'unknown' })
  async createEnquiry(@Param('id') id: string, @Body() body: unknown, @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } }) {
    const parsed = parseOrThrow(enquiryBodySchema, body);
    // Task 8.4: createEnquiry validates listing.status and throws 422 for non-PUBLISHED.
    return this.listings.createEnquiry(id, { ...parsed, seekerId: req.user?.userId });
  }

  // Task 5.7
  @Post(':id/sold')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async markSold(
    @Param('id') id: string,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    return this.listings.markSold(id, req.user!.userId);
  }

  // Task 5.8
  @Post(':id/let')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async markLet(
    @Param('id') id: string,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    return this.listings.markLet(id, req.user!.userId);
  }

  // Task 5.8 (archive)
  @Post(':id/archive')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async archiveListing(
    @Param('id') id: string,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    return this.listings.archiveListing(id, req.user!.userId);
  }

  @Post()
  @HttpCode(201)
  @UseGuards(SessionGuard)
  async create(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const parsed = parseOrThrow(createListingBodySchema, body);
    const listing = await this.listings.create(parsed, req.user!.userId);
    this.logger.log(JSON.stringify({
      event: 'listing-create',
      listingId: listing.id,
      userId: req.user!.userId,
      category: listing.category,
      status: listing.status,
    }));
    return listing;
  }

  @Patch(':id')
  @UseGuards(SessionGuard)
  async update(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const parsed = parseOrThrow(updateListingBodySchema, body);
    return this.listings.update(id, parsed, req.user!);
  }

  @Post(':id/submit')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async submit(
    @Param('id') id: string,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    return this.listings.submitListing(id, req.user!.userId);
  }

  @Post(':id/publish')
  @HttpCode(200)
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  async publish(
    @Param('id') id: string,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    return this.listings.publishListing(id, req.user!.userId);
  }

  @Post(':id/reject')
  @HttpCode(200)
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  async reject(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const parsed = parseOrThrow(z.object({ reason: z.string().min(1).max(500) }), body);
    return this.listings.rejectListing(id, parsed.reason, req.user!.userId);
  }

  @Post(':id/suspend')
  @HttpCode(200)
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  async suspend(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const parsed = parseOrThrow(z.object({ reason: z.string().min(1).max(500) }), body);
    return this.listings.suspendListing(id, parsed.reason, req.user!.userId);
  }

  @Delete(':id')
  @UseGuards(SessionGuard)
  async remove(
    @Param('id') id: string,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const listing = await this.listings.findOneById(id);
    const isAdmin = req.user?.roles?.includes('ADMIN') ?? false;
    if (!isAdmin && listing.advertiserId !== req.user?.userId) {
      throw new NotFoundException(`Listing ${id} not found`);
    }
    return this.listings.softDelete(id);
  }
}
