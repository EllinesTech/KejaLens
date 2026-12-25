import { IsString, Matches, IsUrl } from 'class-validator';

export class MpesaInitiateDto {
  @IsString()
  packageId!: string;

  @IsString()
  @Matches(/^2547\d{8}$/, { message: 'phoneNumber must be in format 2547XXXXXXXX' })
  phoneNumber!: string;
}

export class StripeCreateCheckoutDto {
  @IsString()
  packageId!: string;

  @IsUrl()
  successUrl!: string;

  @IsUrl()
  cancelUrl!: string;
}
