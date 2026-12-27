import { R2Service } from './r2.service';

describe('R2Service', () => {
  let service: R2Service;

  beforeEach(() => {
    service = new R2Service();
    // Clear any env var set by a previous test.
    delete process.env.R2_PUBLIC_BASE_URL;
  });

  // ── getPublicUrl ──────────────────────────────────────────────────────────

  describe('getPublicUrl', () => {
    it('constructs a full URL from base + key', () => {
      process.env.R2_PUBLIC_BASE_URL = 'https://media.kejalens.co.ke';
      expect(service.getPublicUrl('listings/abc/photo.jpg')).toBe(
        'https://media.kejalens.co.ke/listings/abc/photo.jpg',
      );
    });

    it('strips a trailing slash from the base URL', () => {
      process.env.R2_PUBLIC_BASE_URL = 'https://media.kejalens.co.ke/';
      expect(service.getPublicUrl('listings/abc/photo.jpg')).toBe(
        'https://media.kejalens.co.ke/listings/abc/photo.jpg',
      );
    });

    it('throws when R2_PUBLIC_BASE_URL is not set', () => {
      expect(() => service.getPublicUrl('listings/abc/photo.jpg')).toThrow(
        'R2_PUBLIC_BASE_URL is not configured.',
      );
    });
  });

  // ── resolvePublicImageUrl ─────────────────────────────────────────────────

  describe('resolvePublicImageUrl', () => {
    it('returns a full https URL unchanged (no double-prefix)', () => {
      process.env.R2_PUBLIC_BASE_URL = 'https://media.kejalens.co.ke';
      const full = 'https://media.kejalens.co.ke/listings/abc/photo.jpg';
      expect(service.resolvePublicImageUrl(full)).toBe(full);
    });

    it('returns a local static path unchanged', () => {
      process.env.R2_PUBLIC_BASE_URL = 'https://media.kejalens.co.ke';
      const local = '/images/properties/modern-house.jpg';
      expect(service.resolvePublicImageUrl(local)).toBe(local);
    });

    it('prepends base URL to a bare storage key', () => {
      process.env.R2_PUBLIC_BASE_URL = 'https://media.kejalens.co.ke';
      expect(service.resolvePublicImageUrl('listings/abc/photo.jpg')).toBe(
        'https://media.kejalens.co.ke/listings/abc/photo.jpg',
      );
    });

    it('handles trailing slash on base URL', () => {
      process.env.R2_PUBLIC_BASE_URL = 'https://media.kejalens.co.ke/';
      expect(service.resolvePublicImageUrl('listings/abc/photo.jpg')).toBe(
        'https://media.kejalens.co.ke/listings/abc/photo.jpg',
      );
    });

    it('returns the fallback when base URL is missing and a fallback is provided', () => {
      const fallback = '/images/properties/modern-house.jpg';
      expect(service.resolvePublicImageUrl('listings/abc/photo.jpg', fallback)).toBe(fallback);
    });

    it('throws when base URL is missing and no fallback is provided', () => {
      expect(() => service.resolvePublicImageUrl('listings/abc/photo.jpg')).toThrow(
        'R2_PUBLIC_BASE_URL is not configured.',
      );
    });

    it('returns the fallback for an empty key', () => {
      const fallback = '/images/properties/modern-house.jpg';
      expect(service.resolvePublicImageUrl('', fallback)).toBe(fallback);
    });

    it('handles a pub-*.r2.dev style URL unchanged', () => {
      process.env.R2_PUBLIC_BASE_URL = 'https://pub-abc123.r2.dev';
      const existing = 'https://pub-abc123.r2.dev/listings/abc/photo.jpg';
      expect(service.resolvePublicImageUrl(existing)).toBe(existing);
    });

    it('constructs URL with pub-*.r2.dev base for a bare key', () => {
      process.env.R2_PUBLIC_BASE_URL = 'https://pub-abc123.r2.dev';
      expect(service.resolvePublicImageUrl('listings/abc/photo.jpg')).toBe(
        'https://pub-abc123.r2.dev/listings/abc/photo.jpg',
      );
    });
  });
});
