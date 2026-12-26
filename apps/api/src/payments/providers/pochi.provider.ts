import type {
  PaymentProviderContract,
  PaymentProviderKey,
  ProviderCreateResult,
  ProviderOrderContext,
  ProviderVerifyResult,
} from './payment-provider.interface';

/** Pochi la Biashara business number (fixed business identifier, not a secret). */
export const POCHI_BUSINESS_NUMBER = '+254748255466';

export interface PochiProviderOptions {
  /** Free-text instructions configurable from the Super Admin dashboard. */
  instructions?: string | null;
}

/**
 * Pochi la Biashara — manual M-Pesa transfer to the business number above.
 *
 * There is no provider API: createPayment only returns the payment instructions
 * (business number, exact KES amount, unique order reference), and
 * verifyPayment always reports PENDING. Activation can therefore never happen
 * from a customer submission — only a Super Admin approval routed through the
 * ActivationService checks can confirm a Pochi payment.
 */
export class PochiProvider implements PaymentProviderContract {
  readonly key: PaymentProviderKey = 'POCHI';
  readonly label = 'Pochi la Biashara';

  constructor(private readonly opts: PochiProviderOptions) {}

  isConfigured(): boolean {
    return Boolean(POCHI_BUSINESS_NUMBER);
  }

  async createPayment(ctx: ProviderOrderContext): Promise<ProviderCreateResult> {
    return {
      providerRef: ctx.reference,
      instructions: {
        method: 'Pochi la Biashara (M-Pesa)',
        businessNumber: POCHI_BUSINESS_NUMBER,
        amount: `${ctx.amountKes.toFixed(2)} ${ctx.currency}`,
        reference: ctx.reference,
        instructions:
          this.opts.instructions ??
          `Send exactly ${ctx.amountKes.toFixed(2)} ${ctx.currency} via M-Pesa Pochi la Biashara to business number ${POCHI_BUSINESS_NUMBER}, using reference ${ctx.reference} as the account reference. Then submit your M-Pesa transaction reference (and, if requested, a screenshot) below. Your payment stays pending until a KejaLens administrator verifies it.`,
      },
      amount: ctx.amountKes,
      currency: ctx.currency,
    };
  }

  async verifyPayment(providerRef: string): Promise<ProviderVerifyResult> {
    return {
      status: 'PENDING',
      raw: { providerRef, manual: 'POCHI', verification: 'ADMIN_REVIEW_ONLY' },
    };
  }
}
