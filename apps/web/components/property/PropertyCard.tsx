'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { MapPin, Bed, Bath, Eye, GitCompareArrows } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { ImageLightbox } from '../ui/ImageLightbox';
import { useCompareStore } from '../../lib/compare-store';

type PropertyCategory = 'RENTAL' | 'SALE' | 'LAND' | 'COMMERCIAL' | 'SHORT_STAY' | 'DEVELOPMENT';

type ListingStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'PAUSED' | 'REJECTED' | 'ARCHIVED';

export interface PropertyCardProps {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  /** All images for this listing — used by the quick-view lightbox on the card. */
  images?: string[];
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
  id,
  slug,
  title,
  imageUrl,
  images,
  category,
  priceAmount,
  currency,
  county,
  locality,
  bedrooms,
  bathrooms,
  status,
}: PropertyCardProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const { toggle, has, properties } = useCompareStore();
  const isCompared = has(id);
  const compareCount = properties.length;

  // Merge imageUrl into images array, deduplicating
  const allImages = images && images.length > 0 ? images : [imageUrl];

  function openLightbox(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setLightboxOpen(true);
  }

  function handleCompareToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    toggle({ id, slug, title, imageUrl, priceAmount, currency, county, category, bedrooms, bathrooms, status });
  }

  return (
    <>
      <a
        href={`/properties/${slug}`}
        className="group block bg-white rounded-2xl shadow-sm border border-surface overflow-hidden hover:shadow-md transition-shadow duration-200"
      >
        {/* Image — aspect-ratio wrapper prevents CLS */}
        <div className="relative aspect-[16/9] w-full bg-surface overflow-hidden">
          <Image
            src={imageUrl}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            placeholder="blur"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mN8//8/AxAAAiABBfkG/gDQAQIDAQAD0wAAAABJRU5ErkJggg=="
          />
          <div className="absolute top-3 left-3 flex gap-2">
            <Badge variant="accent">{categoryLabels[category]}</Badge>
          </div>
          {/* Quick-view button */}
          <button
            onClick={openLightbox}
            aria-label={`Quick view photos of ${title}`}
            className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/50 hover:bg-primary text-white text-xs font-medium transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
          >
            <Eye size={13} />
            View photos
          </button>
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

          {/* Compare toggle */}
          <button
            onClick={handleCompareToggle}
            aria-label={isCompared ? `Remove ${title} from comparison` : `Add ${title} to comparison`}
            aria-pressed={isCompared}
            className={`mt-3 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              isCompared
                ? 'bg-primary border-primary text-white'
                : 'bg-transparent border-surface text-muted hover:border-primary hover:text-primary'
            }`}
          >
            <GitCompareArrows size={13} />
            {isCompared ? 'Added to compare' : 'Compare'}
          </button>
          {/* Show link to /compare when basket has ≥2 items */}
          {compareCount >= 2 && (
            <a
              href="/compare"
              className="mt-1.5 w-full flex items-center justify-center gap-1 py-1 rounded-lg text-xs text-primary hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              View comparison ({compareCount})
            </a>
          )}
        </div>
      </a>

      {lightboxOpen && (
        <ImageLightbox
          images={allImages}
          initialIndex={0}
          altPrefix={title}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
}
