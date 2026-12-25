import { resolvePort } from './resolve-port';

describe('resolvePort', () => {
  it('returns 3000 when neither PORT nor API_PORT is set', () => {
    expect(resolvePort({})).toBe(3000);
  });

  it('uses PORT when both PORT and API_PORT are set', () => {
    expect(resolvePort({ PORT: '8080', API_PORT: '4000' })).toBe(8080);
  });

  it('falls back to API_PORT when PORT is absent', () => {
    expect(resolvePort({ API_PORT: '4000' })).toBe(4000);
  });

  it('falls back to 3000 when PORT is absent and API_PORT is absent', () => {
    expect(resolvePort({})).toBe(3000);
  });

  it('falls back to API_PORT when PORT is an empty string', () => {
    expect(resolvePort({ PORT: '', API_PORT: '4000' })).toBe(4000);
  });

  it('falls back to 3000 when both PORT and API_PORT are empty strings', () => {
    expect(resolvePort({ PORT: '', API_PORT: '' })).toBe(3000);
  });

  it('falls back to 3000 when PORT is a non-numeric string', () => {
    expect(resolvePort({ PORT: 'invalid' })).toBe(3000);
  });

  it('falls back to 3000 when PORT is non-numeric (API_PORT is not retried)', () => {
    // PORT='bad' is selected over API_PORT by the ?? operator, then rejected as
    // non-numeric. The function does not retry with API_PORT; it returns 3000.
    expect(resolvePort({ PORT: 'bad', API_PORT: '4000' })).toBe(3000);
  });

  it('uses process.env by default (smoke test for no-arg call)', () => {
    // We only confirm the function accepts zero arguments without throwing.
    // The actual value depends on the test runner's environment.
    expect(() => resolvePort()).not.toThrow();
    expect(typeof resolvePort()).toBe('number');
  });

  it('returns a Cloud Run-style port number correctly', () => {
    expect(resolvePort({ PORT: '8080' })).toBe(8080);
  });

  it('rejects a zero port and falls back', () => {
    expect(resolvePort({ PORT: '0' })).toBe(3000);
  });

  it('rejects a negative port and falls back', () => {
    expect(resolvePort({ PORT: '-1' })).toBe(3000);
  });

  it('rejects a float port and falls back', () => {
    expect(resolvePort({ PORT: '8080.5' })).toBe(3000);
  });
});
