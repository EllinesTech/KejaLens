import React from 'react';
import Image from 'next/image';
import { MapPin, Bed, Bath } from 'lucide-react';
import { Badge } from '../ui/Badge';

type PropertyCategory =
  | 'RENTAL'
  | 'SALE'
  | 'LAND'
  | 'COMMERCIAL'
  | 'SHORT_STAY'
  | 'DEVELOPMENT';

type ListingStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'PAUSED' | 'REJECTED' | 'ARCHIVED';

export interface PropertyCardProps {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  category: PropertyCategory;
  priceAmount: string;
  currency: 'KES';
  county: string;
  locality: string;
  subArea?: string | null;
  lat?: number | null;
  lng?: number | null;
  bedrooms?: number;
  bathrooms?: number;
  status: ListingStatus;
  isDemo?: boolean;
}

const categoryLabels: Record<PropertyCategory, string> = {
  RENTAL: 'Rent',
  SALE: 'Sale',
  LAND: 'Land',
  COMMERCIAL: 'Commercial',
  SHORT_STAY: 'Short Stay',
  DEVELOPMENT: 'Development',
};

function formatPrice(amount: string): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return amount;
  return num.toLocaleString('en-KE', { maximumFractionDigits: 0 });
}

export function PropertyCard({
  slug,
  title,
  imageUrl,
  category,
  priceAmount,
  currency,
  county,
  locality,
  bedrooms,
  bathrooms,
  isDemo = false,
}: PropertyCardProps) {
  return (
    <a
      href={`/properties/${slug}`}
      className="group block bg-white rounded-2xl shadow-sm border border-surface overflow-hidden hover:shadow-md transition-shadow duration-200"
    >
      {/* Image */}
      <div className="relative h-48 w-full bg-surface overflow-hidden">
        <Image
          src={imageUrl}
          alt={title}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute top-3 left-3 flex gap-2">
          <Badge variant="accent">{categoryLabels[category]}</Badge>
          {isDemo && <Badge variant="neutral">Demo</Badge>}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <p className="text-lg font-semibold text-primary">
          {currency} {formatPrice(priceAmount)}
        </p>
        <h3 className="mt-1 text-sm font-medium text-ink line-clamp-2">{title}</h3>
        <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-secondary">
          <MapPin size={12} className="shrink-0" />
          {locality}, {county}
        </p>

        {(bedrooms !== undefined || bathrooms !== undefined) && (
          <div className="mt-3 flex items-center gap-4 text-xs text-ink-secondary border-t border-surface pt-3">
            {bedrooms !== undefined && (
              <span className="flex items-center gap-1">
                <Bed size={13} className="shrink-0" />
                {bedrooms} {bedrooms === 1 ? 'bed' : 'beds'}
              </span>
            )}
            {bathrooms !== undefined && (
              <span className="flex items-center gap-1">
                <Bath size={13} className="shrink-0" />
                {bathrooms} {bathrooms === 1 ? 'bath' : 'baths'}
              </span>
            )}
          </div>
        )}
      </div>
    </a>
  );
}
