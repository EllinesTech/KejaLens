import { BadRequestException } from '@nestjs/common';
import type {
  PaymentProviderContract,
  PaymentProviderKey,
  ProviderCreateResult,
  ProviderOrderContext,
  ProviderVerifyResult,
} from './payment-provider.interface';

export interface EquityProviderOptions {
  /** PayBill number supplied later by the business — never invented here. */
  paybill?: string | null;
}

/**
 * Equity PayBill — future integration slot.
 *
 * The PayBill number has not been supplied yet, so the provider reports itself
 * unconfigured and disabled whenever equityPaybill is unset. No placeholder
 * number is ever generated or displayed.
 */
export class EquityProvider implements PaymentProviderContract {
  readonly key: PaymentProviderKey = 'EQUITY';
  readonly label = 'Equity PayBill';

  constructor(private readonly opts: EquityProviderOptions) {}

  isConfigured(): boolean {
    return Boolean(this.opts.paybill && this.opts.paybill.trim().length > 0);
  }

  async createPayment(ctx: ProviderOrderContext): Promise<ProviderCreateResult> {
    if (!this.isConfigured()) {
      throw new BadRequestException('Equity PayBill is not configured yet');
    }
    return {
      providerRef: ctx.reference,
      instructions: {
        method: 'Equity PayBill (M-Pesa)',
        paybillNumber: this.opts.paybill,
        amount: `${ctx.amountKes.toFixed(2)} ${ctx.currency}`,
        reference: ctx.reference,
        instructions:
          `Send exactly ${ctx.amountKes.toFixed(2)} ${ctx.currency} to Equity PayBill ${this.opts.paybill} ` +
          `using reference ${ctx.reference}, then submit your M-Pesa transaction reference for verification.`,
      },
      amount: ctx.amountKes,
      currency: ctx.currency,
    };
  }

  async verifyPayment(providerRef: string): Promise<ProviderVerifyResult> {
    return {
      status: 'PENDING',
      raw: { providerRef, manual: 'EQUITY', verification: 'ADMIN_REVIEW_ONLY' },
    };
  }
}
