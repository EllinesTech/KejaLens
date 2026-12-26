import { Controller, Get, HttpCode, Logger, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { WhatsappService } from './whatsapp.service';
import { RateLimit } from '../common/rate-limit.decorator';
import { RateLimitGuard } from '../common/rate-limit.guard';

@Controller('whatsapp/webhook')
export class WhatsappWebhookController {
  private readonly logger = new Logger(WhatsappWebhookController.name);

  constructor(private readonly whatsapp: WhatsappService) {}

  @Get()
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ): string {
    return this.whatsapp.verifyWebhook(mode, token, challenge);
  }

  @Post()
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @RateLimit({ max: 60, window: 60 })
  async handleWebhook(
    @Req() req: FastifyRequest,
    @Res({ passthrough: false }) reply: FastifyReply,
  ): Promise<void> {
    // Validate HMAC signature if token is configured
    const signature = (req.headers as Record<string, string | undefined>)[
      'x-hub-signature-256'
    ] ?? '';
    const rawBody = JSON.stringify(req.body);
    if (!this.whatsapp.validateHmac(rawBody, signature)) {
      this.logger.warn('WhatsApp webhook HMAC validation failed');
      reply.status(401).send('Unauthorized');
      return;
    }

    await this.whatsapp.processInbound(req.body);
    reply.send('200');
  }
}
