import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export enum PropertyCategory {
  RENTAL = 'RENTAL',
  SALE = 'SALE',
  LAND = 'LAND',
  COMMERCIAL = 'COMMERCIAL',
  SHORT_STAY = 'SHORT_STAY',
  DEVELOPMENT = 'DEVELOPMENT',
}

export class CreateListingDto {
  @IsString()
  title!: string;

  @IsString()
  description!: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsEnum(PropertyCategory)
  category!: PropertyCategory;

  @IsString()
  county!: string;

  @IsString()
  town!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  bedrooms?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  bathrooms?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  sizeM2?: number;

  @IsOptional()
  @IsString()
  address?: string;
}
