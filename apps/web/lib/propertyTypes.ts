/**
 * Per-category property-type options for the search UI.
 *
 * The catalogue has no dedicated propertyType field, so each option filters by
 * keyword match against the listing title (see matchesPropertyType). Values are
 * stable URL tokens; unknown values are ignored by the filter pipeline so stale
 * URLs keep rendering results.
 */

export interface PropertyTypeOption {
  value: string;
  label: string;
  keywords: string[];
}

export type PropertyTypeCategoryKey =
  '' | 'RENTAL' | 'SALE' | 'LAND' | 'COMMERCIAL' | 'SHORT_STAY' | 'DEVELOPMENT';

// ── Keyword sets shared across categories ─────────────────────────────────────
const HOUSE = ['house', 'family house', 'home'];
const APARTMENT = ['apartment'];
const STUDIO = ['studio'];
const TOWNHOUSE = ['townhouse'];
const VILLA = ['villa'];
const MAISONETTE = ['maisonette'];
// Broad on purpose so the "Mansions in Karen" pill matches the Karen family house.
const MANSION = ['mansion', 'maisonette', 'villa', 'family house', 'house', 'home'];
const BUNGALOW = ['bungalow'];
const BEDSITTER = ['bedsitter'];
const SHARED = ['shared', 'bedsitter'];
const PENTHOUSE = ['penthouse'];
const LAND = [
  'residential plot',
  'commercial land',
  'farm land',
  'industrial land',
  'mixed-use',
  'land parcel',
  'plot',
];
const OFFICE = ['office'];
const RETAIL = ['retail'];
const WAREHOUSE = ['warehouse'];
const INDUSTRIAL = ['industrial'];
const COMMERCIAL_BUILDING = ['commercial space', 'commercial'];
const BUSINESS_PREMISES = ['premises', 'commercial'];
const HOLIDAY_HOME = ['holiday home', 'cottage', 'beachfront', 'retreat'];
const SERVICED_APARTMENT = ['serviced apartment'];
const COTTAGE = ['cottage'];
const FURNISHED_APARTMENT = ['furnished apartment'];
const DEVELOPMENT = ['residences', 'estate', 'suites', 'off-plan', 'development'];

// ── Per-category option lists ─────────────────────────────────────────────────
const RENTAL_OPTIONS: PropertyTypeOption[] = [
  { value: 'houses', label: 'Houses', keywords: HOUSE },
  { value: 'apartments', label: 'Apartments', keywords: APARTMENT },
  { value: 'bedsitters', label: 'Bedsitters', keywords: BEDSITTER },
  { value: 'studios', label: 'Studios', keywords: STUDIO },
  { value: 'bungalows', label: 'Bungalows', keywords: BUNGALOW },
  { value: 'mansions', label: 'Mansions', keywords: MANSION },
  { value: 'villas', label: 'Villas', keywords: VILLA },
  { value: 'townhouses', label: 'Townhouses', keywords: TOWNHOUSE },
  { value: 'shared-accommodation', label: 'Shared accommodation', keywords: SHARED },
];

const SALE_OPTIONS: PropertyTypeOption[] = [
  { value: 'houses', label: 'Houses', keywords: HOUSE },
  { value: 'apartments', label: 'Apartments', keywords: APARTMENT },
  { value: 'mansions', label: 'Mansions', keywords: MANSION },
  { value: 'bungalows', label: 'Bungalows', keywords: BUNGALOW },
  { value: 'villas', label: 'Villas', keywords: VILLA },
  { value: 'townhouses', label: 'Townhouses', keywords: TOWNHOUSE },
  { value: 'maisonettes', label: 'Maisonettes', keywords: MAISONETTE },
  { value: 'penthouses', label: 'Penthouses', keywords: PENTHOUSE },
];

const LAND_OPTIONS: PropertyTypeOption[] = [
  { value: 'residential-land', label: 'Residential land', keywords: LAND },
  { value: 'commercial-land', label: 'Commercial land', keywords: LAND },
  { value: 'agricultural-land', label: 'Agricultural land', keywords: LAND },
  { value: 'industrial-land', label: 'Industrial land', keywords: LAND },
  { value: 'mixed-use-land', label: 'Mixed-use land', keywords: LAND },
];

const COMMERCIAL_OPTIONS: PropertyTypeOption[] = [
  { value: 'offices', label: 'Offices', keywords: OFFICE },
  { value: 'retail-shops', label: 'Retail shops', keywords: RETAIL },
  { value: 'warehouses', label: 'Warehouses', keywords: WAREHOUSE },
  { value: 'industrial-premises', label: 'Industrial premises', keywords: INDUSTRIAL },
  { value: 'commercial-buildings', label: 'Commercial buildings', keywords: COMMERCIAL_BUILDING },
  { value: 'business-premises', label: 'Business premises', keywords: BUSINESS_PREMISES },
];

const SHORT_STAY_OPTIONS: PropertyTypeOption[] = [
  { value: 'holiday-homes', label: 'Holiday homes', keywords: HOLIDAY_HOME },
  { value: 'serviced-apartments', label: 'Serviced apartments', keywords: SERVICED_APARTMENT },
  { value: 'villas', label: 'Villas', keywords: VILLA },
  { value: 'cottages', label: 'Cottages', keywords: COTTAGE },
  { value: 'furnished-apartments', label: 'Furnished apartments', keywords: FURNISHED_APARTMENT },
];

const DEVELOPMENT_OPTIONS: PropertyTypeOption[] = [
  { value: 'residential-developments', label: 'Residential developments', keywords: DEVELOPMENT },
  { value: 'commercial-developments', label: 'Commercial developments', keywords: DEVELOPMENT },
  { value: 'off-plan-projects', label: 'Off-plan projects', keywords: DEVELOPMENT },
  { value: 'new-developments', label: 'New developments', keywords: DEVELOPMENT },
];

/** '' holds the union of every category list, de-duplicated by value. */
const ALL_OPTIONS: PropertyTypeOption[] = [
  ...RENTAL_OPTIONS,
  ...SALE_OPTIONS,
  ...LAND_OPTIONS,
  ...COMMERCIAL_OPTIONS,
  ...SHORT_STAY_OPTIONS,
  ...DEVELOPMENT_OPTIONS,
].filter((option, index, all) => all.findIndex((o) => o.value === option.value) === index);

export const PROPERTY_TYPE_OPTIONS: Record<PropertyTypeCategoryKey, PropertyTypeOption[]> = {
  '': ALL_OPTIONS,
  RENTAL: RENTAL_OPTIONS,
  SALE: SALE_OPTIONS,
  LAND: LAND_OPTIONS,
  COMMERCIAL: COMMERCIAL_OPTIONS,
  SHORT_STAY: SHORT_STAY_OPTIONS,
  DEVELOPMENT: DEVELOPMENT_OPTIONS,
};

/** Resolve a property-type URL value to its option, or undefined when unknown. */
export function findPropertyType(value: string): PropertyTypeOption | undefined {
  if (!value) return undefined;
  return ALL_OPTIONS.find((option) => option.value === value);
}

/** True when the listing title contains any of the option's keywords. */
export function matchesPropertyType(title: string, option: PropertyTypeOption): boolean {
  const haystack = title.toLowerCase();
  return option.keywords.some((keyword) => haystack.includes(keyword.toLowerCase()));
}
