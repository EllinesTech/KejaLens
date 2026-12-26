import { IsString, MinLength } from 'class-validator';

/** POST /payments/orders */
export class CreateOrderDto {
  @IsString()
  packageId!: string;
}

/** POST /payments/paystack/initiate and /payments/paypal/create-order */
export class ProviderPaymentDto {
  @IsString()
  paymentId!: string;
}

/** POST /payments/paypal/capture */
export class PayPalCaptureDto {
  @IsString()
  paymentId!: string;
}

/** POST /payments/pochi/submit (JSON path) */
export class PochiSubmitDto {
  @IsString()
  paymentId!: string;

  @IsString()
  @MinLength(4)
  customerSubmittedRef!: string;
}
