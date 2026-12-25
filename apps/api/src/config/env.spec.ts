/**
 * Tests for getEnv() — focusing on the production encryption-key guard.
 *
 * We re-require the module in each test so the singleton cache is fresh.
 */

const ALL_ZERO_KEY = '0'.repeat(64);
const VALID_KEY = 'a'.repeat(64);

/** Minimum env vars needed to pass Zod validation. */
const BASE_ENV: Record<string, string> = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  MEILISEARCH_HOST: 'http://localhost:7700',
  MEILISEARCH_MASTER_KEY: 'masterkey',
};

function loadFreshEnv() {
  // Clear the module from Jest's cache so the singleton is reset.
  jest.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('./env') as { getEnv: () => unknown };
}

describe('getEnv() – encryption key guard', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    // Restore process.env to the state before each test.
    for (const key of Object.keys(process.env)) {
      if (!(key in originalEnv)) delete process.env[key];
    }
    Object.assign(process.env, originalEnv);
    jest.resetModules();
  });

  it('allows the all-zero key in development (NODE_ENV=development)', () => {
    Object.assign(process.env, {
      ...BASE_ENV,
      NODE_ENV: 'development',
      DOCUMENT_ENCRYPTION_KEY: ALL_ZERO_KEY,
    });
    const { getEnv } = loadFreshEnv();
    expect(() => getEnv()).not.toThrow();
  });

  it('allows the all-zero key in test (NODE_ENV=test)', () => {
    Object.assign(process.env, {
      ...BASE_ENV,
      NODE_ENV: 'test',
      DOCUMENT_ENCRYPTION_KEY: ALL_ZERO_KEY,
    });
    const { getEnv } = loadFreshEnv();
    expect(() => getEnv()).not.toThrow();
  });

  it('rejects the all-zero key in production (NODE_ENV=production)', () => {
    Object.assign(process.env, {
      ...BASE_ENV,
      NODE_ENV: 'production',
      DOCUMENT_ENCRYPTION_KEY: ALL_ZERO_KEY,
    });
    const { getEnv } = loadFreshEnv();
    expect(() => getEnv()).toThrow('DOCUMENT_ENCRYPTION_KEY must not be the all-zero development placeholder');
  });

  it('accepts a valid non-zero key in production', () => {
    Object.assign(process.env, {
      ...BASE_ENV,
      NODE_ENV: 'production',
      DOCUMENT_ENCRYPTION_KEY: VALID_KEY,
    });
    const { getEnv } = loadFreshEnv();
    expect(() => getEnv()).not.toThrow();
    const env = (getEnv as () => { DOCUMENT_ENCRYPTION_KEY: string })();
    expect(env.DOCUMENT_ENCRYPTION_KEY).toBe(VALID_KEY);
  });

  it('never logs the key value in the error message', () => {
    Object.assign(process.env, {
      ...BASE_ENV,
      NODE_ENV: 'production',
      DOCUMENT_ENCRYPTION_KEY: ALL_ZERO_KEY,
    });
    const { getEnv } = loadFreshEnv();
    let errorMessage = '';
    try {
      getEnv();
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : String(err);
    }
    // The error must not contain the actual key value.
    expect(errorMessage).not.toContain(ALL_ZERO_KEY);
  });

  it('fails on a missing DOCUMENT_ENCRYPTION_KEY in production (no default)', () => {
    Object.assign(process.env, {
      ...BASE_ENV,
      NODE_ENV: 'production',
    });
    delete process.env.DOCUMENT_ENCRYPTION_KEY;
    const { getEnv } = loadFreshEnv();
    // With no key provided in production the Zod default ('0'×64) applies,
    // which the guard then rejects as the all-zero placeholder.
    expect(() => getEnv()).toThrow();
  });
});
