'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { getEnv } from '../../lib/env';
import { useAuth } from '../../lib/auth-context';
import MediaUploader from './MediaUploader';

// ── Types ─────────────────────────────────────────────────────────────────────

type TransactionType = 'BUY' | 'RENT' | 'SHORT_STAY' | 'COMMERCIAL' | 'LAND' | 'DEVELOPMENT';

const TRANSACTION_TYPES: { value: TransactionType; label: string }[] = [
  { value: 'BUY', label: 'For Sale (Buy)' },
  { value: 'RENT', label: 'For Rent' },
  { value: 'SHORT_STAY', label: 'Short Stay' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'LAND', label: 'Land' },
  { value: 'DEVELOPMENT', label: 'Development' },
];

const PROPERTY_TYPES_BY_TRANSACTION: Record<TransactionType, string[]> = {
  BUY: ['Apartment', 'House', 'Villa', 'Townhouse', 'Studio', 'Penthouse'],
  RENT: ['Apartment', 'House', 'Villa', 'Townhouse', 'Studio', 'Penthouse'],
  COMMERCIAL: ['Office', 'Retail', 'Warehouse', 'Industrial'],
  LAND: ['Residential Land', 'Agricultural Land', 'Commercial Land'],
  SHORT_STAY: ['Apartment', 'Villa', 'Cottage', 'Guesthouse'],
  DEVELOPMENT: ['Mixed-Use', 'Residential Development', 'Commercial Development'],
};

const AMENITY_OPTIONS = [
  'Parking',
  'Swimming Pool',
  'Gym',
  'Security',
  'Backup Generator',
  'Borehole',
  'CCTV',
  'Garden',
  'Balcony',
  'Lift/Elevator',
  'Fibre Internet',
  'Solar Power',
];

interface FieldErrors {
  transactionType?: string;
  propertyType?: string;
  title?: string;
  description?: string;
  priceAmount?: string;
  currency?: string;
  bedrooms?: string;
  bathrooms?: string;
  floorAreaValue?: string;
  furnishedStatus?: string;
  condition?: string;
  availableFrom?: string;
  leaseDurationMonths?: string;
  guestCapacity?: string;
  county?: string;
  locality?: string;
  addressLabel?: string;
  latitude?: string;
  longitude?: string;
}

interface ListingEditorProps {
  listingId?: string;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ListingEditor({ listingId }: ListingEditorProps) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const isEditMode = !!listingId;

  // Form state
  const [transactionType, setTransactionType] = useState<TransactionType>('BUY');
  const [propertyType, setPropertyType] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceAmount, setPriceAmount] = useState('');
  const [currency, setCurrency] = useState<'KES' | 'USD'>('KES');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [floorAreaValue, setFloorAreaValue] = useState('');
  const [floorAreaUnit, setFloorAreaUnit] = useState<'SQM' | 'SQFT'>('SQM');
  const [furnishedStatus, setFurnishedStatus] = useState('');
  const [condition, setCondition] = useState('');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [availableFrom, setAvailableFrom] = useState('');
  const [leaseDurationMonths, setLeaseDurationMonths] = useState('');
  const [guestCapacity, setGuestCapacity] = useState('');
  const [isNewDevelopment, setIsNewDevelopment] = useState(false);
  const [isOffPlan, setIsOffPlan] = useState(false);
  const [county, setCounty] = useState('');
  const [locality, setLocality] = useState('');
  const [addressLabel, setAddressLabel] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  // UI state
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');
  // After a new listing is created, show the media upload step
  const [createdListingId, setCreatedListingId] = useState<string | null>(null);

  // Reset propertyType when transactionType changes
  useEffect(() => {
    setPropertyType('');
  }, [transactionType]);

  // Load existing listing in edit mode
  useEffect(() => {
    if (!isEditMode) return;
    const loadListing = async () => {
      try {
        const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
        const res = await fetch(`${apiUrl}/listings/${listingId}`, {
          credentials: 'include',
        });
        if (!res.ok) {
          setLoadError('Could not load listing. It may not exist or you do not have access.');
          return;
        }
        const data = await res.json();
        setTransactionType(data.transactionType ?? 'BUY');
        setPropertyType(data.propertyType ?? '');
        setTitle(data.title ?? '');
        setDescription(data.description ?? '');
        setPriceAmount(data.priceAmount != null ? String(data.priceAmount) : '');
        setCurrency(data.currency ?? 'KES');
        setBedrooms(data.bedrooms != null ? String(data.bedrooms) : '');
        setBathrooms(data.bathrooms != null ? String(data.bathrooms) : '');
        setFloorAreaValue(data.floorAreaValue != null ? String(data.floorAreaValue) : '');
        setFloorAreaUnit(data.floorAreaUnit ?? 'SQM');
        setFurnishedStatus(data.furnishedStatus ?? '');
        setCondition(data.condition ?? '');
        setAmenities(data.amenities ?? []);
        setAvailableFrom(data.availableFrom ? data.availableFrom.substring(0, 10) : '');
        setLeaseDurationMonths(
          data.leaseDurationMonths != null ? String(data.leaseDurationMonths) : '',
        );
        setGuestCapacity(data.guestCapacity != null ? String(data.guestCapacity) : '');
        setIsNewDevelopment(!!data.isNewDevelopment);
        setIsOffPlan(!!data.isOffPlan);
        setCounty(data.county ?? '');
        setLocality(data.locality ?? '');
        setAddressLabel(data.addressLabel ?? '');
        setLatitude(data.latitude != null ? String(data.latitude) : '');
        setLongitude(data.longitude != null ? String(data.longitude) : '');
      } catch {
        setLoadError('Could not load listing. Check your connection and try again.');
      }
    };
    loadListing();
  }, [isEditMode, listingId]);

  // ── Visibility rules ────────────────────────────────────────────────────────

  const showBedrooms = transactionType !== 'COMMERCIAL' && transactionType !== 'LAND';
  const showBathrooms = transactionType !== 'LAND';
  const showFurnished = transactionType !== 'LAND';
  const showLeaseDuration = transactionType === 'RENT';
  const showGuestCapacity = transactionType === 'SHORT_STAY';

  // ── Validation ──────────────────────────────────────────────────────────────

  function validateField(name: keyof FieldErrors, value: string): string {
    switch (name) {
      case 'transactionType':
        return value ? '' : 'Please select a transaction type.';
      case 'propertyType':
        return value ? '' : 'Please select a property type.';
      case 'title':
        if (!value.trim()) return 'Title is required.';
        if (value.trim().length < 10) return 'Title must be at least 10 characters.';
        if (value.trim().length > 150) return 'Title must be 150 characters or fewer.';
        return '';
      case 'description':
        if (!value.trim()) return 'Description is required.';
        if (value.trim().length < 50) return 'Description must be at least 50 characters.';
        if (value.trim().length > 5000) return 'Description must be 5000 characters or fewer.';
        return '';
      case 'priceAmount': {
        if (!value) return 'Price is required.';
        const n = parseFloat(value);
        if (isNaN(n) || n < 0) return 'Price must be 0 or greater.';
        return '';
      }
      case 'county':
        return value.trim() ? '' : 'County is required.';
      case 'locality':
        return value.trim() ? '' : 'Locality is required.';
      case 'bedrooms': {
        if (!value) return '';
        const n = parseInt(value, 10);
        if (isNaN(n) || n < 0 || n > 20) return 'Bedrooms must be between 0 and 20.';
        return '';
      }
      case 'bathrooms': {
        if (!value) return '';
        const n = parseInt(value, 10);
        if (isNaN(n) || n < 0 || n > 20) return 'Bathrooms must be between 0 and 20.';
        return '';
      }
      case 'latitude': {
        if (!value) return '';
        const n = parseFloat(value);
        if (isNaN(n) || n < -90 || n > 90) return 'Latitude must be between -90 and 90.';
        return '';
      }
      case 'longitude': {
        if (!value) return '';
        const n = parseFloat(value);
        if (isNaN(n) || n < -180 || n > 180) return 'Longitude must be between -180 and 180.';
        return '';
      }
      default:
        return '';
    }
  }

  function handleBlur(name: keyof FieldErrors, value: string) {
    const required: Array<keyof FieldErrors> = [
      'transactionType',
      'propertyType',
      'title',
      'description',
      'priceAmount',
      'county',
      'locality',
    ];
    if (required.includes(name)) {
      setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  }

  function validateAll(): FieldErrors {
    const errors: FieldErrors = {};

    errors.transactionType = validateField('transactionType', transactionType);
    errors.propertyType = validateField('propertyType', propertyType);
    errors.title = validateField('title', title);
    errors.description = validateField('description', description);
    errors.priceAmount = validateField('priceAmount', priceAmount);
    errors.county = validateField('county', county);
    errors.locality = validateField('locality', locality);

    if (bedrooms) errors.bedrooms = validateField('bedrooms', bedrooms);
    if (bathrooms) errors.bathrooms = validateField('bathrooms', bathrooms);
    if (latitude) errors.latitude = validateField('latitude', latitude);
    if (longitude) errors.longitude = validateField('longitude', longitude);

    // Strip empty error strings
    return Object.fromEntries(
      Object.entries(errors).filter(([, v]) => v),
    ) as FieldErrors;
  }

  // ── Amenity toggle ──────────────────────────────────────────────────────────

  function toggleAmenity(amenity: string) {
    setAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity],
    );
  }

  // ── Submit ──────────────────────────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError('');

    if (!user) {
      router.replace('/login?next=/post-property');
      return;
    }

    const errors = validateAll();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const body: Record<string, unknown> = {
        transactionType,
        propertyType,
        title: title.trim(),
        description: description.trim(),
        priceAmount: parseFloat(priceAmount),
        currency,
        amenities,
        isNewDevelopment,
        isOffPlan,
        county: county.trim(),
        locality: locality.trim(),
      };

      if (showBedrooms && bedrooms) body.bedrooms = parseInt(bedrooms, 10);
      if (showBathrooms && bathrooms) body.bathrooms = parseInt(bathrooms, 10);
      if (floorAreaValue) {
        body.floorAreaValue = parseFloat(floorAreaValue);
        body.floorAreaUnit = floorAreaUnit;
      }
      if (showFurnished && furnishedStatus) body.furnishedStatus = furnishedStatus;
      if (condition) body.condition = condition;
      if (availableFrom) body.availableFrom = availableFrom;
      if (showLeaseDuration && leaseDurationMonths)
        body.leaseDurationMonths = parseInt(leaseDurationMonths, 10);
      if (showGuestCapacity && guestCapacity)
        body.guestCapacity = parseInt(guestCapacity, 10);
      if (addressLabel.trim()) body.addressLabel = addressLabel.trim();
      if (latitude) body.latitude = parseFloat(latitude);
      if (longitude) body.longitude = parseFloat(longitude);

      const url = isEditMode
        ? `${apiUrl}/listings/${listingId}`
        : `${apiUrl}/listings`;

      const res = await fetch(url, {
        method: isEditMode ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          message?: string;
          errors?: Record<string, string[]>;
        };
        if (data.errors) {
          const mapped: FieldErrors = {};
          for (const [field, messages] of Object.entries(data.errors)) {
            (mapped as Record<string, string>)[field] = messages[0] ?? '';
          }
          setFieldErrors(mapped);
        } else {
          setServerError(
            typeof data.message === 'string'
              ? data.message
              : 'Submission failed. Please try again.',
          );
        }
        return;
      }

      if (isEditMode) {
        router.push('/account/listings');
      } else {
        const created = (await res.json()) as { id?: string };
        if (created.id) {
          setCreatedListingId(created.id);
        } else {
          router.push('/account/listings');
        }
      }
    } catch {
      setServerError('Could not reach KejaLens. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (!isLoading && !user) {
    router.replace('/login?next=/post-property');
    return null;
  }

  if (loadError) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-6 py-8 text-center text-sm text-red-700">
        {loadError}
      </div>
    );
  }

  // Step 2: media upload after a new listing is created
  if (createdListingId) {
    return (
      <div className="flex flex-col gap-6">
        <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          Listing saved! Add photos or videos below, then continue to your listings.
        </div>

        <fieldset className="flex flex-col gap-4">
          <legend className="text-base font-semibold text-ink mb-1">Photos &amp; Videos</legend>
          <MediaUploader listingId={createdListingId} />
        </fieldset>

        <div className="pt-2">
          <Button
            variant="primary"
            size="md"
            type="button"
            onClick={() => router.push('/account/listings')}
          >
            Done — go to my listings
          </Button>
        </div>
      </div>
    );
  }

  const selectClass =
    'block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent';
  const selectErrorClass =
    'block w-full rounded-lg border border-error ring-1 ring-error px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent';

  const propertyTypeOptions = PROPERTY_TYPES_BY_TRANSACTION[transactionType] ?? [];

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit} noValidate>
      {/* Server-level error */}
      {serverError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      {/* ── Section: Listing type ── */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-base font-semibold text-ink mb-1">Listing Type</legend>

        {/* Transaction Type */}
        <div className="flex flex-col gap-1">
          <label htmlFor="le-transactionType" className="text-sm font-medium text-ink">
            Transaction Type <span className="text-error">*</span>
          </label>
          <select
            id="le-transactionType"
            value={transactionType}
            onChange={(e) => setTransactionType(e.target.value as TransactionType)}
            onBlur={(e) => handleBlur('transactionType', e.target.value)}
            className={fieldErrors.transactionType ? selectErrorClass : selectClass}
          >
            {TRANSACTION_TYPES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {fieldErrors.transactionType && (
            <p className="text-xs text-error">{fieldErrors.transactionType}</p>
          )}
        </div>

        {/* Property Type */}
        <div className="flex flex-col gap-1">
          <label htmlFor="le-propertyType" className="text-sm font-medium text-ink">
            Property Type <span className="text-error">*</span>
          </label>
          <select
            id="le-propertyType"
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            onBlur={(e) => handleBlur('propertyType', e.target.value)}
            className={fieldErrors.propertyType ? selectErrorClass : selectClass}
          >
            <option value="">Select property type</option>
            {propertyTypeOptions.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>
          {fieldErrors.propertyType && (
            <p className="text-xs text-error">{fieldErrors.propertyType}</p>
          )}
        </div>
      </fieldset>

      {/* ── Section: Details ── */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-base font-semibold text-ink mb-1">Property Details</legend>

        <Input
          id="le-title"
          label="Title"
          placeholder="e.g. Modern 3-Bedroom Apartment in Westlands"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => handleBlur('title', title)}
          error={fieldErrors.title}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="le-description" className="text-sm font-medium text-ink">
            Description <span className="text-error">*</span>
          </label>
          <textarea
            id="le-description"
            rows={5}
            placeholder="Describe the property — features, neighbourhood, nearby amenities... (min 50 characters)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() => handleBlur('description', description)}
            className={[
              'block w-full rounded-lg border px-3 py-2.5 text-sm text-ink placeholder:text-muted',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none',
              fieldErrors.description ? 'border-error ring-1 ring-error' : 'border-surface',
            ].join(' ')}
          />
          <div className="flex justify-between">
            {fieldErrors.description ? (
              <p className="text-xs text-error">{fieldErrors.description}</p>
            ) : (
              <span />
            )}
            <p className="text-xs text-muted">{description.length}/5000</p>
          </div>
        </div>

        {/* Price */}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Input
              id="le-priceAmount"
              label="Price"
              type="number"
              placeholder="e.g. 85000"
              required
              value={priceAmount}
              onChange={(e) => setPriceAmount(e.target.value)}
              onBlur={() => handleBlur('priceAmount', priceAmount)}
              error={fieldErrors.priceAmount}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="le-currency" className="text-sm font-medium text-ink">
              Currency
            </label>
            <select
              id="le-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as 'KES' | 'USD')}
              className={selectClass}
            >
              <option value="KES">KES</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        {/* Bedrooms & Bathrooms */}
        {(showBedrooms || showBathrooms) && (
          <div className="grid grid-cols-2 gap-4">
            {showBedrooms && (
              <Input
                id="le-bedrooms"
                label="Bedrooms"
                type="number"
                placeholder="e.g. 3"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                onBlur={() => handleBlur('bedrooms', bedrooms)}
                error={fieldErrors.bedrooms}
              />
            )}
            {showBathrooms && (
              <Input
                id="le-bathrooms"
                label="Bathrooms"
                type="number"
                placeholder="e.g. 2"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                onBlur={() => handleBlur('bathrooms', bathrooms)}
                error={fieldErrors.bathrooms}
              />
            )}
          </div>
        )}

        {/* Floor area */}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Input
              id="le-floorAreaValue"
              label="Floor Area (optional)"
              type="number"
              placeholder="e.g. 120"
              value={floorAreaValue}
              onChange={(e) => setFloorAreaValue(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="le-floorAreaUnit" className="text-sm font-medium text-ink">
              Unit
            </label>
            <select
              id="le-floorAreaUnit"
              value={floorAreaUnit}
              onChange={(e) => setFloorAreaUnit(e.target.value as 'SQM' | 'SQFT')}
              className={selectClass}
            >
              <option value="SQM">SQM</option>
              <option value="SQFT">SQFT</option>
            </select>
          </div>
        </div>

        {/* Furnished status */}
        {showFurnished && (
          <div className="flex flex-col gap-1">
            <label htmlFor="le-furnishedStatus" className="text-sm font-medium text-ink">
              Furnished Status
            </label>
            <select
              id="le-furnishedStatus"
              value={furnishedStatus}
              onChange={(e) => setFurnishedStatus(e.target.value)}
              className={selectClass}
            >
              <option value="">Select furnished status</option>
              <option value="FURNISHED">Furnished</option>
              <option value="SEMI_FURNISHED">Semi-Furnished</option>
              <option value="UNFURNISHED">Unfurnished</option>
            </select>
          </div>
        )}

        {/* Condition */}
        <div className="flex flex-col gap-1">
          <label htmlFor="le-condition" className="text-sm font-medium text-ink">
            Condition
          </label>
          <select
            id="le-condition"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className={selectClass}
          >
            <option value="">Select condition</option>
            <option value="NEW">New</option>
            <option value="GOOD">Good</option>
            <option value="NEEDS_RENOVATION">Needs Renovation</option>
          </select>
        </div>
      </fieldset>

      {/* ── Section: Availability ── */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-base font-semibold text-ink mb-1">Availability</legend>

        <Input
          id="le-availableFrom"
          label="Available From"
          type="date"
          value={availableFrom}
          onChange={(e) => setAvailableFrom(e.target.value)}
        />

        {showLeaseDuration && (
          <Input
            id="le-leaseDuration"
            label="Lease Duration (months)"
            type="number"
            placeholder="e.g. 12"
            value={leaseDurationMonths}
            onChange={(e) => setLeaseDurationMonths(e.target.value)}
            error={fieldErrors.leaseDurationMonths}
          />
        )}

        {showGuestCapacity && (
          <Input
            id="le-guestCapacity"
            label="Guest Capacity"
            type="number"
            placeholder="e.g. 4"
            value={guestCapacity}
            onChange={(e) => setGuestCapacity(e.target.value)}
            error={fieldErrors.guestCapacity}
          />
        )}
      </fieldset>

      {/* ── Section: Amenities ── */}
      <fieldset className="flex flex-col gap-3">
        <legend className="text-base font-semibold text-ink mb-1">Amenities</legend>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2 gap-x-4">
          {AMENITY_OPTIONS.map((amenity) => (
            <label key={amenity} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={amenities.includes(amenity)}
                onChange={() => toggleAmenity(amenity)}
                className="h-4 w-4 rounded border-surface text-primary focus:ring-primary"
              />
              <span className="text-sm text-ink">{amenity}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* ── Section: Development flags ── */}
      <fieldset className="flex flex-col gap-3">
        <legend className="text-base font-semibold text-ink mb-1">Additional Info</legend>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isNewDevelopment}
            onChange={(e) => setIsNewDevelopment(e.target.checked)}
            className="h-4 w-4 rounded border-surface text-primary focus:ring-primary"
          />
          <span className="text-sm text-ink">New Development</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isOffPlan}
            onChange={(e) => setIsOffPlan(e.target.checked)}
            className="h-4 w-4 rounded border-surface text-primary focus:ring-primary"
          />
          <span className="text-sm text-ink">Off-Plan</span>
        </label>
      </fieldset>

      {/* ── Section: Location ── */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-base font-semibold text-ink mb-1">Location</legend>

        <div className="grid grid-cols-2 gap-4">
          <Input
            id="le-county"
            label="County"
            placeholder="e.g. Nairobi"
            required
            value={county}
            onChange={(e) => setCounty(e.target.value)}
            onBlur={() => handleBlur('county', county)}
            error={fieldErrors.county}
          />
          <Input
            id="le-locality"
            label="Locality / Neighbourhood"
            placeholder="e.g. Westlands"
            required
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            onBlur={() => handleBlur('locality', locality)}
            error={fieldErrors.locality}
          />
        </div>

        <Input
          id="le-addressLabel"
          label="Street Address (optional)"
          placeholder="e.g. 14 Westlands Road"
          value={addressLabel}
          onChange={(e) => setAddressLabel(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            id="le-latitude"
            label="Latitude (optional)"
            type="number"
            placeholder="e.g. -1.2921"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            onBlur={() => handleBlur('latitude', latitude)}
            error={fieldErrors.latitude}
          />
          <Input
            id="le-longitude"
            label="Longitude (optional)"
            type="number"
            placeholder="e.g. 36.8219"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            onBlur={() => handleBlur('longitude', longitude)}
            error={fieldErrors.longitude}
          />
        </div>
      </fieldset>

      {/* ── Submit ── */}
      <div className="pt-2 flex flex-col gap-3">
        <Button variant="primary" size="md" type="submit" disabled={submitting}>
          {submitting
            ? isEditMode
              ? 'Saving…'
              : 'Submitting…'
            : isEditMode
              ? 'Save Changes'
              : 'Submit Listing'}
        </Button>
        {!isEditMode && (
          <p className="text-center text-xs text-ink-secondary">
            By submitting you agree to our{' '}
            <a href="/property-listing-policy" className="text-primary hover:underline">
              listing policy
            </a>
            . Listings are reviewed before going live.
          </p>
        )}
      </div>
    </form>
  );
}
