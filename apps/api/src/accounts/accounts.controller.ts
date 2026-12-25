import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { AccountsService } from './accounts.service';
import { SessionGuard } from '../common/session.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { updateMeBodySchema, savedSearchBodySchema, updateSavedSearchBodySchema, availabilityBodySchema } from './accounts.dto';

type AuthedRequest = FastifyRequest & { user: { userId: string; roles: string[] } };
function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

@Controller()
@UseGuards(SessionGuard)
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get('me')
  async getMe(@Req() req: AuthedRequest) {
    return this.accounts.getMe(req.user.userId);
  }

  @Patch('me')
  async updateMe(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(updateMeBodySchema, body);
    return this.accounts.updateMe(req.user.userId, input);
  }

  @Get('me/preferences')
  async getPreferences(@Req() req: AuthedRequest) {
    return this.accounts.getPreferences(req.user.userId);
  }

  @Put('me/preferences')
  async setPreferences(@Req() req: AuthedRequest, @Body() body: unknown) {
    return this.accounts.setPreferences(req.user.userId, body);
  }

  @Get('me/saved-properties')
  async getSavedProperties(
    @Req() req: AuthedRequest,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.accounts.getSavedProperties(
      req.user.userId,
      page ? parseInt(page, 10) : 1,
      pageSize ? parseInt(pageSize, 10) : 20,
    );
  }

  @Post('me/saved-properties/:listingId')
  async saveProperty(@Req() req: AuthedRequest, @Param('listingId') listingId: string) {
    return this.accounts.saveProperty(req.user.userId, listingId);
  }

  @Delete('me/saved-properties/:listingId')
  async unsaveProperty(@Req() req: AuthedRequest, @Param('listingId') listingId: string) {
    await this.accounts.unsaveProperty(req.user.userId, listingId);
    return { message: 'Removed' };
  }

  @Get('me/saved-searches')
  async getSavedSearches(@Req() req: AuthedRequest) {
    return this.accounts.getSavedSearches(req.user.userId);
  }

  @Post('me/saved-searches')
  async createSavedSearch(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(savedSearchBodySchema, body);
    return this.accounts.createSavedSearch(req.user.userId, input.criteriaJson);
  }

  @Delete('me/saved-searches/:id')
  async deleteSavedSearch(@Req() req: AuthedRequest, @Param('id') id: string) {
    await this.accounts.deleteSavedSearch(req.user.userId, id);
    return { message: 'Deleted' };
  }

  @Patch('me/saved-searches/:id')
  async updateSavedSearch(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseOrThrow(updateSavedSearchBodySchema, body);
    return this.accounts.updateSavedSearch(req.user.userId, id, input.alertEnabled, input.name);
  }

  // Task 21.7 — top-level /saved-searches routes (alias for me/* routes)
  @Get('saved-searches')
  async listSavedSearches(@Req() req: AuthedRequest) {
    return this.accounts.getSavedSearches(req.user.userId);
  }

  @Post('saved-searches')
  async createSavedSearchAlias(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(savedSearchBodySchema, body);
    return this.accounts.createSavedSearch(req.user.userId, input.criteriaJson);
  }

  @Patch('saved-searches/:id')
  async updateSavedSearchAlias(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseOrThrow(updateSavedSearchBodySchema, body);
    return this.accounts.updateSavedSearch(req.user.userId, id, input.alertEnabled, input.name);
  }

  @Delete('saved-searches/:id')
  async deleteSavedSearchAlias(@Req() req: AuthedRequest, @Param('id') id: string) {
    await this.accounts.deleteSavedSearch(req.user.userId, id);
    return { message: 'Deleted' };
  }

  @Get('me/enquiries')
  async getEnquiries(@Req() req: AuthedRequest) {
    return this.accounts.getEnquiries(req.user.userId);
  }

  @Get('me/notifications')
  async getNotifications(@Req() req: AuthedRequest) {
    return this.accounts.getNotifications(req.user.userId);
  }

  @Post('me/delete-request')
  async createDeleteRequest(@Req() req: AuthedRequest) {
    return this.accounts.createDeleteRequest(req.user.userId);
  }

  @Get('me/subscription')
  async getSubscription(@Req() req: AuthedRequest) {
    return this.accounts.getSubscription(req.user.userId);
  }

  @Get('me/verification')
  async getVerification(@Req() req: AuthedRequest) {
    return this.accounts.getVerification(req.user.userId);
  }

  @Get('me/data-export')
  async getDataExport(@Req() req: AuthedRequest, @Res() res: FastifyReply) {
    const data = await this.accounts.getDataExport(req.user.userId);
    res
      .header('Content-Disposition', 'attachment; filename=kejalens-data-export.json')
      .header('Content-Type', 'application/json')
      .send(JSON.stringify(data, null, 2));
  }

  // Task 19.4: PATCH /account — record re-consent to updated terms
  @Patch('account')
  @HttpCode(200)
  async updateTermsConsent(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(
      z.object({
        termsVersion: z.string().min(1),
        termsAcceptedAt: z.string().datetime(),
      }),
      body,
    );
    return this.accounts.updateTermsConsent(req.user.userId, input.termsVersion, new Date(input.termsAcceptedAt));
  }

  // Task 18.6: DELETE /account — pseudonymise user and purge data
  @Delete('account')
  @HttpCode(204)
  async deleteAccount(@Req() req: AuthedRequest) {
    await this.accounts.deleteAccount(req.user.userId);
  }

  @Get('me/listings')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'AGENT', 'AGENCY')
  async getOwnListings(@Req() req: AuthedRequest) {
    return this.accounts.getOwnListings(req.user.userId);
  }

  @Get('me/listings/:id')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'AGENT', 'AGENCY')
  async getOwnListingById(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.accounts.getOwnListingById(req.user.userId, id);
  }

  @Patch('me/listings/:id/availability')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'AGENT', 'AGENCY')
  async updateAvailability(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseOrThrow(availabilityBodySchema, body);
    return this.accounts.updateListingAvailability(req.user.userId, id, input.availability);
  }

  @Get('me/listings/:id/enquiries')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'AGENT', 'AGENCY')
  async getListingEnquiries(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.accounts.getListingEnquiries(req.user.userId, id);
  }

  @Get('me/listings/:id/analytics')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'AGENT', 'AGENCY')
  async getListingAnalytics(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.accounts.getListingAnalytics(req.user.userId, id);
  }

  // Task 10.5: POST /account/appeal — suspend appeal
  @Post('account/appeal')
  @HttpCode(201)
  async submitAppeal(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(
      z.object({ message: z.string().min(20, 'Message must be at least 20 characters') }),
      body,
    );
    return this.accounts.submitAppeal(req.user.userId, input.message);
  }
}
