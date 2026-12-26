import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { PaymentsService } from './payments.service';
import {
  CreateOrderDto,
  PayPalCaptureDto,
  PochiSubmitDto,
  ProviderPaymentDto,
} from './payments.dto';
import { SessionGuard } from '../common/session.guard';
import type { RequestUser } from '../common/session.guard';

type AuthedRequest = FastifyRequest & { user: RequestUser; rawBody?: Buffer };

const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024;

@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  // -------------------------------------------------------------------------
  // GET /api/v1/payments/methods — enabled payment methods (masked metadata)
  // -------------------------------------------------------------------------

  @Get('payments/methods')
  async listMethods() {
    return this.payments.listMethods();
  }

  // -------------------------------------------------------------------------
  // POST /api/v1/payments/orders — create a unique pending payment order
  // -------------------------------------------------------------------------

  @Post('payments/orders')
  @UseGuards(SessionGuard)
  @HttpCode(201)
  async createOrder(@Req() req: AuthedRequest, @Body() body: CreateOrderDto) {
    return this.payments.createOrder(req.user.userId, body.packageId);
  }

  // -------------------------------------------------------------------------
  // POST /api/v1/payments/paystack/initiate
  // -------------------------------------------------------------------------

  @Post('payments/paystack/initiate')
  @UseGuards(SessionGuard)
  @HttpCode(200)
  async paystackInitiate(@Req() req: AuthedRequest, @Body() body: ProviderPaymentDto) {
    return this.payments.paystackInitiate(req.user.userId, body.paymentId);
  }

  // -------------------------------------------------------------------------
  // POST /api/v1/payments/paystack/verify/:paymentId — frontend polling path;
  // always performs independent server-side provider verification.
  // -------------------------------------------------------------------------

  @Post('payments/paystack/verify/:paymentId')
  @UseGuards(SessionGuard)
  @HttpCode(200)
  async paystackVerify(@Req() req: AuthedRequest, @Param('paymentId') paymentId: string) {
    return this.payments.paystackVerify(req.user.userId, paymentId);
  }

  // -------------------------------------------------------------------------
  // POST /api/v1/payments/paystack/webhook — no auth, raw body, HMAC-SHA512
  // -------------------------------------------------------------------------

  @Post('payments/paystack/webhook')
  @HttpCode(200)
  async paystackWebhook(
    @Req() req: AuthedRequest,
    @Headers('x-paystack-signature') signature: string,
    @Body() _body: unknown,
  ) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(_body));
    return this.payments.paystackWebhook(rawBody.toString('utf8'), signature);
  }

  // -------------------------------------------------------------------------
  // POST /api/v1/payments/paypal/create-order and /capture (SessionGuard)
  // -------------------------------------------------------------------------

  @Post('payments/paypal/create-order')
  @UseGuards(SessionGuard)
  @HttpCode(200)
  async paypalCreateOrder(@Req() req: AuthedRequest, @Body() body: ProviderPaymentDto) {
    return this.payments.paypalCreateOrder(req.user.userId, body.paymentId);
  }

  @Post('payments/paypal/capture')
  @UseGuards(SessionGuard)
  @HttpCode(200)
  async paypalCapture(@Req() req: AuthedRequest, @Body() body: PayPalCaptureDto) {
    return this.payments.paypalCapture(req.user.userId, body.paymentId);
  }

  // -------------------------------------------------------------------------
  // POST /api/v1/payments/paypal/webhook — no auth, provider-verified
  // -------------------------------------------------------------------------

  @Post('payments/paypal/webhook')
  @HttpCode(200)
  async paypalWebhook(@Req() req: AuthedRequest, @Body() _body: unknown) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(_body));
    return this.payments.paypalWebhook(rawBody.toString('utf8'), req.headers);
  }

  // -------------------------------------------------------------------------
  // POST /api/v1/payments/pochi/submit — JSON or multipart with screenshot
  // -------------------------------------------------------------------------

  @Post('payments/pochi/submit')
  @UseGuards(SessionGuard)
  @HttpCode(200)
  async pochiSubmit(@Req() req: AuthedRequest, @Body() body: unknown) {
    let paymentId: string | undefined;
    let customerSubmittedRef: string | undefined;
    let screenshot: { buffer: Buffer } | null = null;

    const contentType = String(
      (req.headers as Record<string, string | string[] | undefined>)['content-type'] ?? '',
    );

    if (contentType.startsWith('multipart/')) {
      const parts = (req as unknown as { parts?: () => AsyncIterable<Record<string, unknown>> })
        .parts;
      if (typeof parts !== 'function') {
        throw new BadRequestException('Multipart support not available on this request');
      }
      for await (const part of parts.call(req)) {
        if (part.type === 'file') {
          const chunks: Buffer[] = [];
          let totalBytes = 0;
          for await (const chunk of part.file as AsyncIterable<Buffer>) {
            totalBytes += chunk.length;
            if (totalBytes > MAX_SCREENSHOT_BYTES) {
              throw new BadRequestException('Screenshot exceeds the 10 MB limit');
            }
            chunks.push(chunk);
          }
          screenshot = { buffer: Buffer.concat(chunks) };
        } else if (part.fieldname === 'paymentId') {
          paymentId = String(part.value ?? '');
        } else if (part.fieldname === 'customerSubmittedRef') {
          customerSubmittedRef = String(part.value ?? '');
        }
      }
    } else {
      const parsed = body as PochiSubmitDto;
      paymentId = parsed?.paymentId;
      customerSubmittedRef = parsed?.customerSubmittedRef;
    }

    if (!paymentId || !customerSubmittedRef) {
      throw new BadRequestException('paymentId and customerSubmittedRef are required');
    }

    return this.payments.pochiSubmit(req.user.userId, {
      paymentId,
      customerSubmittedRef,
      screenshot,
    });
  }

  // -------------------------------------------------------------------------
  // GET /api/v1/payments/subscription/current — subscription lookup
  // -------------------------------------------------------------------------

  @Get('payments/subscription/current')
  @UseGuards(SessionGuard)
  async getCurrentSubscription(@Req() req: AuthedRequest) {
    return this.payments.getCurrentSubscription(req.user.userId);
  }

  // -------------------------------------------------------------------------
  // GET /api/v1/payments/history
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
