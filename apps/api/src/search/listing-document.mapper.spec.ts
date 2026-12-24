import { toListingDocument } from './listing-document.mapper';
// Minimal structural Decimal stub — specs stay dependency-light and never
// depend on the generated Prisma client namespace.
function decimal(value: string) {
  return {
    toString: () => value,
    toFixed: (dp: number) => Number(value).toFixed(dp),
  };
}

describe('toListingDocument', () => {
  it('maps a Prisma Listing row to a flat document with Decimal fields as strings', () => {
    const listing = {
      id: 'cku-listing-1',
      slug: 'kileleshwa-2-bedroom-rental',
      title: 'Bright 2-bedroom apartment in Kileleshwa',
      description: 'A modern two bedroom apartment with ample parking and 24/7 security.',
      category: 'RENTAL',
      status: 'PUBLISHED',
      priceAmount: decimal('65000.00'),
      currency: 'KES',
      county: 'Nairobi',
      locality: 'Kileleshwa',
      addressLabel: 'Oloitokitok Road',
      bedrooms: 2,
      bathrooms: 1,
      landSizeValue: decimal('0.25'),
      landSizeUnit: 'acre',
      advertiserId: 'cku-user-1',
      publishedAt: new Date('2026-12-01T00:00:00.000Z'),
    };

    const doc = toListingDocument(listing);

    expect(doc).toEqual({
      id: 'cku-listing-1',
      slug: 'kileleshwa-2-bedroom-rental',
      title: 'Bright 2-bedroom apartment in Kileleshwa',
      description: 'A modern two bedroom apartment with ample parking and 24/7 security.',
      category: 'RENTAL',
      status: 'PUBLISHED',
      priceAmount: 65000,
      priceAmountDisplay: '65000.00',
      currency: 'KES',
      county: 'Nairobi',
      locality: 'Kileleshwa',
      subArea: null,
      addressLabel: 'Oloitokitok Road',
      bedrooms: 2,
      bathrooms: 1,
      propertyType: null,
      transactionType: null,
      floorAreaValue: null,
      floorAreaUnit: null,
      landSizeValue: 0.25,
      landSizeUnit: 'acre',
      furnished: null,
      condition: null,
      amenities: [],
      availableFrom: null,
      leaseDurationMonths: null,
      guestCapacity: null,
      isNewDevelopment: false,
      isOffPlan: false,
      isVerified: false,
      expiresAt: null,
      publishedAt: 1796083200000,
      createdAt: null,
      advertiserType: 'OWNER',
    });
    expect(typeof doc.priceAmount).toBe('number');
    expect(doc.priceAmountDisplay).toBe('65000.00');
    expect(doc.landSizeValue).toBe(0.25);
  });

  it('maps absent optional spatial/land fields to null', () => {
    const doc = toListingDocument({
      id: 'cku-listing-2',
      slug: 'kitengela-plot-sale',
      title: 'Half acre plot for sale in Kitengela',
      description: 'Ready title deed plot on tarmac road access near Kitengela town.',
      category: 'LAND',
      status: 'PUBLISHED',
      priceAmount: decimal('2500000.00'),
      currency: 'KES',
      county: 'Kajiado',
      locality: 'Kitengela',
      addressLabel: null,
      bedrooms: null,
      bathrooms: null,
      landSizeValue: null,
      landSizeUnit: null,
    });

    expect(doc.addressLabel).toBeNull();
    expect(doc.bedrooms).toBeNull();
    expect(doc.bathrooms).toBeNull();
    expect(doc.landSizeValue).toBeNull();
    expect(doc.landSizeUnit).toBeNull();
  });
});
