/**
 * Provider-agnostic payment contract.
 *
 * Implementations are fetch-based (no new npm packages) and receive everything
 * they need (credentials, mode, base URLs) from the orchestrating
 * PaymentsService, which resolves credentials from PaymentProviderConfig
 * (encrypted) or server-side environment variables. Secrets never cross this
 * boundary into a controller response.
 */
export type PaymentProviderKey = 'PAYSTACK' | 'PAYPAL' | 'POCHI' | 'EQUITY';

export type ProviderPaymentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'FAILED'
  | 'EXPIRED'
  | 'REFUNDED';

export interface ProviderOrderContext {
  paymentId: string;
  /** Server-generated customer-facing payment reference (KLX-…). */
  reference: string;
  amountKes: number;
  currency: string;
  email?: string | null;
  packageName?: string | null;
  callbackUrl?: string | null;
}

export interface ProviderCreateResult {
  providerRef: string;
  authorizationUrl?: string;
  instructions?: Record<string, unknown>;
  amount: number;
  currency: string;
}

export interface ProviderVerifyResult {
  status: ProviderPaymentStatus;
  amount?: number;
  currency?: string;
  receiptUrl?: string;
  raw: unknown;
}

export interface ProviderRefundResult {
  refundStatus: string;
  refundRef?: string;
}

export interface PaymentProviderContract {
  readonly key: PaymentProviderKey;
  readonly label: string;
  /** Whether usable credentials/configuration exist for the resolved mode. */
  isConfigured(): boolean;
  createPayment(ctx: ProviderOrderContext): Promise<ProviderCreateResult>;
  verifyPayment(providerRef: string): Promise<ProviderVerifyResult>;
  refund?(providerRef: string, amount?: number): Promise<ProviderRefundResult>;
}
