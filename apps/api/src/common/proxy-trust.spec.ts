import { resolveTrustProxy } from './proxy-trust';

describe('resolveTrustProxy', () => {
  it('returns false for an empty string', () => {
    expect(resolveTrustProxy('')).toBe(false);
  });

  it('returns false for a whitespace-only string', () => {
    expect(resolveTrustProxy('   ')).toBe(false);
  });

  it('returns an array for a single IP', () => {
    expect(resolveTrustProxy('203.0.113.1')).toEqual(['203.0.113.1']);
  });

  it('returns an array for a single CIDR', () => {
    expect(resolveTrustProxy('10.0.0.0/8')).toEqual(['10.0.0.0/8']);
  });

  it('splits a comma-separated list into trimmed entries', () => {
    expect(resolveTrustProxy('10.0.0.0/8,192.168.0.0/16')).toEqual([
      '10.0.0.0/8',
      '192.168.0.0/16',
    ]);
  });

  it('tolerates spaces around commas', () => {
    expect(resolveTrustProxy('  10.0.0.0/8 , 203.0.113.0/24  ')).toEqual([
      '10.0.0.0/8',
      '203.0.113.0/24',
    ]);
  });

  it('filters out empty entries from double-comma input', () => {
    expect(resolveTrustProxy('10.0.0.1,,10.0.0.2')).toEqual(['10.0.0.1', '10.0.0.2']);
  });
});
