import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Headers,
  HttpCode,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { PaymentsService } from './payments.service';
import { MpesaInitiateDto, StripeCreateCheckoutDto } from './payments.dto';
import { SessionGuard } from '../common/session.guard';
import type { RequestUser } from '../common/session.guard';

type AuthedRequest = FastifyRequest & { user: RequestUser; rawBody?: Buffer };

@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  // -------------------------------------------------------------------------
  // Task 13.1 — POST /api/v1/payments/mpesa/initiate
  // -------------------------------------------------------------------------

  @Post('payments/mpesa/initiate')
  @UseGuards(SessionGuard)
  @HttpCode(200)
  async mpesaInitiate(@Req() req: AuthedRequest, @Body() body: MpesaInitiateDto) {
    return this.payments.mpesaInitiate(req.user.userId, body.packageId, body.phoneNumber);
  }

  // -------------------------------------------------------------------------
  // Task 13.2 — POST /api/v1/payments/mpesa/callback (no auth)
  // -------------------------------------------------------------------------

  @Post('payments/mpesa/callback')
  @HttpCode(200)
  async mpesaCallback(@Body() body: unknown) {
    return this.payments.mpesaCallback(body);
  }

  // -------------------------------------------------------------------------
  // Task 13.3 — POST /api/v1/payments/stripe/create-checkout
  // -------------------------------------------------------------------------

  @Post('payments/stripe/create-checkout')
  @UseGuards(SessionGuard)
  @HttpCode(200)
  async stripeCreateCheckout(
    @Req() req: AuthedRequest,
    @Body() body: StripeCreateCheckoutDto,
  ) {
    return this.payments.stripeCreateCheckout(
      req.user.userId,
      body.packageId,
      body.successUrl,
      body.cancelUrl,
    );
  }

  // -------------------------------------------------------------------------
  // Task 13.4 — POST /api/v1/payments/stripe/webhook (no auth, raw body)
  // -------------------------------------------------------------------------

  @Post('payments/stripe/webhook')
  @HttpCode(200)
  async stripeWebhook(
    @Req() req: AuthedRequest,
    @Headers('stripe-signature') signature: string,
    @Body() _body: unknown,
  ) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(_body));
    return this.payments.stripeWebhook(rawBody, signature);
  }

  // -------------------------------------------------------------------------
  // Task 13.6 — GET /api/v1/payments/history
  // -------------------------------------------------------------------------

  @Get('payments/history')
  @UseGuards(SessionGuard)
  async getPaymentHistory(
    @Req() req: AuthedRequest,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    const safeLimit = Math.min(limit, 100);
    return this.payments.getPaymentHistory(req.user.userId, page, safeLimit);
  }
}
