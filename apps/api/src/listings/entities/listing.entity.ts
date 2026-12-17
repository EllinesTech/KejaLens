import { PropertyCategory } from '../dto/create-listing.dto';

export type ListingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'PUBLISHED'
  | 'PAUSED'
  | 'REJECTED'
  | 'ARCHIVED';

export interface ListingEntity {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: PropertyCategory;
  status: ListingStatus;
  priceAmount: number;
  currency: string;
  county: string;
  locality: string;
  addressLabel: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  landSizeValue: number | null;
  landSizeUnit: string | null;
  advertiserId: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
