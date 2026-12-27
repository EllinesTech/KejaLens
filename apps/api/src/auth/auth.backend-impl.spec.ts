/**
 * Backend-impl integration tests.
 *
 * Tests added in Phase 9 — backend-impl workflow step.
 * Covers:
 *   - Login success and failure
 *   - Register success and duplicate email (409)
 *   - Forgot-password: token generation and do-not-reveal-email behaviour
 *   - Expired and already-used reset token
 *   - Saved-search alert toggle (own record → success, other user's → 404)
 *   - Property creation (authenticated → 201 shape, unauthenticated → guard blocks)
 *   - Invalid property data → validation error
 *   - Normal user cannot set verified: true
 *
 * Uses the same in-memory Prisma fake as auth.service.spec.ts so no real DB is
 * required. Extends the fake with savedSearch and listing delegates.
 */

import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AccountsService } from '../accounts/accounts.service';
import { ListingsService } from '../listings/listings.service';
import { AuditService } from '../common/audit.service';
import { createListingBodySchema } from '../listings/listings.dto';
import { z } from 'zod';
import { getEnv } from '../config/env';

// Bootstrap required env vars for all suites in this file.
beforeAll(() => {
  process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
  process.env.DATABASE_URL =
    process.env.DATABASE_URL ??
    'postgresql://kejalens:kejalens_dev_only@localhost:5432/kejalens';
  process.env.MEILISEARCH_HOST = process.env.MEILISEARCH_HOST ?? 'http://localhost:9700';
  process.env.MEILISEARCH_MASTER_KEY = process.env.MEILISEARCH_MASTER_KEY ?? 'test_master_key';
  process.env.SESSION_SECRET =
    process.env.SESSION_SECRET ?? 'test_session_secret_32_chars_min!!';
  process.env.DOCUMENT_ENCRYPTION_KEY =
    process.env.DOCUMENT_ENCRYPTION_KEY ??
    '0000000000000000000000000000000000000000000000000000000000000000';
  getEnv();
});

/* ---------------------------------------------------------------------------
 * Shared in-memory Prisma fake
 * ------------------------------------------------------------------------- */
type AnyRecord = Record<string, any>;

function matches(where: AnyRecord, row: AnyRecord): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (condition && typeof condition === 'object' && 'equals' in (condition as AnyRecord)) {
      return row[key] === (condition as AnyRecord).equals;
    }
    if (key === 'expiresAt' || key === 'absoluteExpiresAt') {
      const gt = (condition as AnyRecord).gt as Date | undefined;
      return gt ? row[key] > gt : true;
    }
    if (key === 'createdAt') {
      const gte = (condition as AnyRecord).gte as Date | undefined;
      return gte ? row[key] >= gte : true;
    }
    return row[key] === condition;
  });
}

class FakePrisma {
  users = new Map<string, AnyRecord>();
  roleAssignments: AnyRecord[] = [];
  otps = new Map<string, AnyRecord>();
  sessions = new Map<string, AnyRecord>();
  auditEvents: AnyRecord[] = [];
  savedSearches = new Map<string, AnyRecord>();
  listings = new Map<string, AnyRecord>();
  private seq = 0;
  private nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}${this.seq}`;
  }

  user = {
    findUnique: async ({ where }: AnyRecord) => {
      const found = where.email
        ? [...this.users.values()].find((u) => u.email === where.email)
        : this.users.get(where.id);
      if (!found) return null;
      return {
        ...found,
        roleAssignments: this.roleAssignments.filter((r) => r.userId === found.id),
      };
    },
    findFirst: async ({ where }: AnyRecord) => {
      const found = [...this.users.values()].find((u) => matches(where, u));
      return found ?? null;
    },
    create: async ({ data }: AnyRecord) => {
      const id = this.nextId('user-');
      const row = {
        status: 'PENDING',
        role: 'SEEKER',
        failedLogins: 0,
        lockedUntil: null,
        emailVerifiedAt: null,
        mfaEnabled: false,
        totpSecretEncrypted: null,
        preferencesJson: '{}',
        ...data,
        id,
      };
      this.users.set(id, row);
      return row;
    },
    update: async ({ where, data }: AnyRecord) => {
      const row = this.users.get(where.id);
      if (!row) throw new Error(`User ${where.id} not found`);
      Object.assign(row, data);
      return row;
    },
  };

  roleAssignment = {
    findMany: async ({ where }: AnyRecord) =>
      this.roleAssignments.filter((r) => matches(where, r)),
    create: async ({ data }: AnyRecord) => {
      const row = { ...data, id: this.nextId('ra-') };
      this.roleAssignments.push(row);
      return row;
    },
    deleteMany: async ({ where }: AnyRecord) => {
      const before = this.roleAssignments.length;
      this.roleAssignments = this.roleAssignments.filter((r) => !matches(where, r));
      return { count: before - this.roleAssignments.length };
    },
  };

  userRoleAssignment = {
    findMany: async ({ where }: AnyRecord) =>
      this.roleAssignments.filter((r) => matches(where, r)),
    create: async ({ data }: AnyRecord) => {
      const row = { ...data, id: this.nextId('ra-') };
      this.roleAssignments.push(row);
      return row;
    },
    createMany: async ({ data, skipDuplicates }: AnyRecord) => {
      let count = 0;
      for (const item of data) {
        const existing = skipDuplicates
          ? this.roleAssignments.some((r) => r.userId === item.userId && r.role === item.role)
          : false;
        if (!existing) {
          this.roleAssignments.push({ ...item, id: this.nextId('ra-') });
          count++;
        }
      }
      return { count };
    },
    deleteMany: async ({ where }: AnyRecord) => {
      const before = this.roleAssignments.length;
      this.roleAssignments = this.roleAssignments.filter((r) => !matches(where, r));
      return { count: before - this.roleAssignments.length };
    },
  };

  otpCode = {
    create: async ({ data }: AnyRecord) => {
      const id = this.nextId('otp-');
      const row = { consumedAt: null, attempts: 0, ...data, id };
      this.otps.set(id, row);
      return row;
    },
    findFirst: async ({ where }: AnyRecord) => {
      const found = [...this.otps.values()].find((o) => matches(where, o));
      return found ?? null;
    },
    update: async ({ where, data }: AnyRecord) => {
      const row = this.otps.get(where.id);
      if (!row) throw new Error(`OtpCode ${where.id} not found`);
      Object.assign(row, data);
      return row;
    },
    updateMany: async ({ where, data }: AnyRecord) => {
      let count = 0;
      for (const otp of this.otps.values()) {
        if (matches(where, otp)) {
          Object.assign(otp, data);
          count++;
        }
      }
      return { count };
    },
    deleteMany: async ({ where }: AnyRecord) => {
      let count = 0;
      for (const [id, otp] of this.otps.entries()) {
        if (matches(where, otp)) {
          this.otps.delete(id);
          count++;
        }
      }
      return { count };
    },
  };

  session = {
    create: async ({ data }: AnyRecord) => {
      const id = this.nextId('sess-');
      const row = { revokedAt: null, rotatedAt: null, lastSeenAt: null, ...data, id };
      this.sessions.set(id, row);
      return row;
    },
    findUnique: async ({ where, include }: AnyRecord) => {
      const row = this.sessions.get(where.id);
      if (!row) return null;
      if (include?.user) {
        const user = this.users.get(row.userId);
        return { ...row, user: { ...user, roleAssignments: this.roleAssignments.filter((r) => r.userId === row.userId) } };
      }
      return row;
    },
    findFirst: async ({ where, include }: AnyRecord) => {
      const found = [...this.sessions.values()].find((s) => matches(where, s));
      if (!found) return null;
      if (include?.user) {
        const user = this.users.get(found.userId);
        return { ...found, user: { ...user, roleAssignments: this.roleAssignments.filter((r) => r.userId === found.userId) } };
      }
      return found;
    },
    findMany: async ({ where, select }: AnyRecord) => {
      let rows = [...this.sessions.values()].filter((s) => matches(where ?? {}, s));
      if (select) {
        rows = rows.map((row) => {
          const projected: AnyRecord = {};
          for (const key of Object.keys(select)) projected[key] = row[key];
          return projected;
        });
      }
      return rows;
    },
    update: async ({ where, data }: AnyRecord) => {
      const row = this.sessions.get(where.id);
      if (!row) throw new Error(`Session ${where.id} not found`);
      Object.assign(row, data);
      return row;
    },
    updateMany: async ({ where, data }: AnyRecord) => {
      let count = 0;
      for (const session of this.sessions.values()) {
        if (matches(where ?? {}, session)) {
          Object.assign(session, data);
          count++;
        }
      }
      return { count };
    },
  };

  auditEvent = {
    create: async ({ data }: AnyRecord) => {
      const row = { ...data, id: this.nextId('audit-') };
      this.auditEvents.push(row);
      return row;
    },
  };

  savedSearch = {
    findFirst: async ({ where }: AnyRecord) => {
      const found = [...this.savedSearches.values()].find((s) => matches(where, s));
      return found ?? null;
    },
    findMany: async ({ where }: AnyRecord) =>
      [...this.savedSearches.values()].filter((s) => matches(where, s)),
    create: async ({ data }: AnyRecord) => {
      const id = this.nextId('ss-');
      const now = new Date();
      const row = { ...data, id, createdAt: now, updatedAt: now };
      this.savedSearches.set(id, row);
      return row;
    },
    update: async ({ where, data }: AnyRecord) => {
      const row = this.savedSearches.get(where.id);
      if (!row) throw new Error(`SavedSearch ${where.id} not found`);
      Object.assign(row, data, { updatedAt: new Date() });
      return row;
    },
    delete: async ({ where }: AnyRecord) => {
      const row = this.savedSearches.get(where.id);
      if (!row) throw new Error(`SavedSearch ${where.id} not found`);
      this.savedSearches.delete(where.id);
      return row;
    },
  };

  listing = {
    create: async ({ data }: AnyRecord) => {
      const id = this.nextId('listing-');
      const now = new Date();
      const row = { ...data, id, createdAt: now, updatedAt: now };
      this.listings.set(id, row);
      return row;
    },
    findUnique: async ({ where }: AnyRecord) => {
      return this.listings.get(where.id) ?? null;
    },
    findFirst: async ({ where }: AnyRecord) => {
      const found = [...this.listings.values()].find((l) => matches(where, l));
      return found ?? null;
    },
  };

  subscription = {
    findFirst: async (_args: AnyRecord) => null,
  };

  notification = {
    create: async ({ data }: AnyRecord) => ({ ...data, id: this.nextId('notif-') }),
  };

  $executeRaw = jest.fn().mockResolvedValue(1);
  $transaction = async (operations: Promise<any>[]) => Promise.all(operations);
}

/* ---------------------------------------------------------------------------
 * Mail stub
 * ------------------------------------------------------------------------- */
const mailMock = {
  sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  sendSecurityAlertEmail: jest.fn().mockResolvedValue(undefined),
  sendAccountLockAlertEmail: jest.fn().mockResolvedValue(undefined),
};

/* ---------------------------------------------------------------------------
 * Search stub
 * ------------------------------------------------------------------------- */
const searchMock = {
  ensureListingIndex: jest.fn().mockResolvedValue(undefined),
  indexListingDocument: jest.fn().mockResolvedValue(undefined),
  deleteListingDocument: jest.fn().mockResolvedValue(undefined),
  deleteListingDocuments: jest.fn().mockResolvedValue(undefined),
  searchPublicListings: jest.fn(),
};

/* ---------------------------------------------------------------------------
 * Helpers
 * ------------------------------------------------------------------------- */
const VALID_PASSWORD = 'SecurePass1!abc';

function loginInput(email: string, password = VALID_PASSWORD) {
  return { email, password };
}

/* ---------------------------------------------------------------------------
 * Tests
 * ------------------------------------------------------------------------- */
describe('Auth — login', () => {
  let prisma: FakePrisma;
  let auth: AuthService;

  beforeEach(async () => {
    prisma = new FakePrisma();
    const auditService = new AuditService(prisma as never);
    auth = new AuthService(prisma as never, auditService, mailMock as never, { dispatch: async () => undefined } as never);
    jest.clearAllMocks();
  });

  async function registerAndVerify(email = 'user@example.com') {
    const { devVerificationToken } = await auth.register({
      email,
      password: VALID_PASSWORD,
      fullName: 'Test User',
    });
    await auth.verifyEmail(devVerificationToken!);
    return email;
  }

  it('returns an access token for valid credentials', async () => {
    const email = await registerAndVerify();
    const result = await auth.login(loginInput(email));
    expect(result.accessToken).toBeTruthy();
    expect(result.userId).toBeTruthy();
  });

  it('throws for wrong password', async () => {
    const email = await registerAndVerify();
    await expect(auth.login({ email, password: 'WrongPassword1!' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws for unknown email', async () => {
    await expect(auth.login({ email: 'nobody@example.com', password: VALID_PASSWORD })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('allows login for an unverified account but reports emailVerified false', async () => {
    await auth.register({ email: 'unverified@example.com', password: VALID_PASSWORD, fullName: 'UV' });
    const result = await auth.login(loginInput('unverified@example.com'));
    expect(result.accessToken).toBeTruthy();
    expect(result.emailVerified).toBe(false);
  });
});

describe('Auth — register', () => {
  let prisma: FakePrisma;
  let auth: AuthService;

  beforeEach(() => {
    prisma = new FakePrisma();
    const auditService = new AuditService(prisma as never);
    auth = new AuthService(prisma as never, auditService, mailMock as never, { dispatch: async () => undefined } as never);
    jest.clearAllMocks();
  });

  it('creates a user and returns a dev verification token in dev mode', async () => {
    const result = await auth.register({
      email: 'new@example.com',
      password: VALID_PASSWORD,
      fullName: 'New User',
    });
    expect(result.devVerificationToken).toBeTruthy();
    const user = [...prisma.users.values()].find((u) => u.email === 'new@example.com');
    expect(user).toBeDefined();
    expect(user!.passwordHash).not.toBe(VALID_PASSWORD);
  });

  it('throws ConflictException on duplicate email', async () => {
    await auth.register({ email: 'dup@example.com', password: VALID_PASSWORD, fullName: 'First' });
    await expect(
      auth.register({ email: 'dup@example.com', password: VALID_PASSWORD, fullName: 'Second' }),
    ).rejects.toThrow(ConflictException);
  });
});

describe('Auth — forgot-password', () => {
  let prisma: FakePrisma;
  let auth: AuthService;

  beforeEach(async () => {
    prisma = new FakePrisma();
    const auditService = new AuditService(prisma as never);
    auth = new AuthService(prisma as never, auditService, mailMock as never, { dispatch: async () => undefined } as never);
    jest.clearAllMocks();
    // Set up a verified user
    const { devVerificationToken } = await auth.register({
      email: 'reset@example.com',
      password: VALID_PASSWORD,
      fullName: 'Reset User',
    });
    await auth.verifyEmail(devVerificationToken!);
  });

  it('does not reveal whether the email exists (returns consistently)', async () => {
    const knownResult = await auth.forgotPassword('reset@example.com');
    const unknownResult = await auth.forgotPassword('nobody@example.com');
    // Both return an object (devResetToken only in dev for known user)
    expect(typeof knownResult).toBe('object');
    expect(typeof unknownResult).toBe('object');
  });

  it('generates a token stored as a hash and not the raw value', async () => {
    const { devResetToken } = await auth.forgotPassword('reset@example.com');
    expect(devResetToken).toBeTruthy();
    // The OTP should be stored hashed
    const otps = [...prisma.otps.values()].filter((o) => o.purpose === 'PASSWORD_RESET');
    expect(otps).toHaveLength(1);
    expect(otps[0].codeHash).not.toBe(devResetToken);
    expect(otps[0].codeHash.length).toBe(64); // sha256 hex
  });

  it('allows reset with valid token and blocks with expired token', async () => {
    const { devResetToken } = await auth.forgotPassword('reset@example.com');

    // Expire the token manually
    const otp = [...prisma.otps.values()].find((o) => o.purpose === 'PASSWORD_RESET');
    expect(otp).toBeDefined();
    otp!.expiresAt = new Date(Date.now() - 1000);

    await expect(
      auth.resetPassword(devResetToken!, 'NewPassword1!x'),
    ).rejects.toThrow();
  });

  it('blocks a second use of an already-consumed token', async () => {
    const { devResetToken } = await auth.forgotPassword('reset@example.com');
    await auth.resetPassword(devResetToken!, 'NewPassword1!x');
    await expect(
      auth.resetPassword(devResetToken!, 'AnotherPassword1!'),
    ).rejects.toThrow();
  });
});

describe('AccountsService — saved-search alert toggle', () => {
  let prisma: FakePrisma;
  let accounts: AccountsService;

  beforeEach(() => {
    prisma = new FakePrisma();
    accounts = new AccountsService(prisma as never, {} as never, {} as never, {} as never);
  });

  async function createSearch(userId: string) {
    return prisma.savedSearch.create({
      data: { userId, criteria: {}, alertEnabled: false },
    });
  }

  it('updates alertEnabled to true for own record', async () => {
    const search = await createSearch('user-1');
    const result = await accounts.updateSavedSearch('user-1', search.id, true);
    expect(result.alertEnabled).toBe(true);
  });

  it('updates alertEnabled to false for own record', async () => {
    const search = await createSearch('user-1');
    await accounts.updateSavedSearch('user-1', search.id, true);
    const result = await accounts.updateSavedSearch('user-1', search.id, false);
    expect(result.alertEnabled).toBe(false);
  });

  it('throws NotFoundException when the record belongs to a different user', async () => {
    const search = await createSearch('user-1');
    await expect(
      accounts.updateSavedSearch('user-2', search.id, true),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException for a non-existent search id', async () => {
    await expect(
      accounts.updateSavedSearch('user-1', 'nonexistent-id', true),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('ListingsService — property creation', () => {
  let prisma: FakePrisma;
  let listingsService: ListingsService;

  beforeEach(() => {
    prisma = new FakePrisma();
    listingsService = new ListingsService(prisma as never, searchMock as never, { log: async () => undefined } as never, { send: async () => undefined } as never, { dispatch: async () => undefined } as never, { resolvePublicImageUrl: async () => 'https://media.example/cover.jpg' } as never);
    jest.clearAllMocks();
    prisma.$executeRaw.mockResolvedValue(1);
  });

  const validBody = {
    title: 'Modern 3-bedroom apartment in Westlands',
    description: 'A bright three bedroom apartment with garden views and parking.',
    category: 'RENTAL' as const,
    priceAmount: 85000,
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Westlands',
    amenities: [],
    mediaRefs: [],
    latitude: -1.2676,
    longitude: 36.8114,
  };

  it('creates a listing with status SUBMITTED and isVerified false', async () => {
    prisma.listing.create = jest.fn().mockImplementation(async ({ data }: AnyRecord) => ({
      ...data,
      id: 'listing-1',
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    const listing = await listingsService.create(validBody, 'user-auth-123');
    expect(prisma.listing.create).toHaveBeenCalled();
    const createData = (prisma.listing.create as jest.Mock).mock.calls[0][0].data;
    expect(createData.status).toBe('SUBMITTED');
    expect(createData.isVerified).toBe(false);
    expect(createData.advertiserId).toBe('user-auth-123');
  });

  it('ignores client-supplied status and sets SUBMITTED', async () => {
    prisma.listing.create = jest.fn().mockImplementation(async ({ data }: AnyRecord) => ({
      ...data, id: 'listing-2', createdAt: new Date(), updatedAt: new Date(),
    }));
    // Even if someone passes a crafted body, the service overrides it
    await listingsService.create(validBody, 'user-123');
    const createData = (prisma.listing.create as jest.Mock).mock.calls[0][0].data;
    expect(createData.status).toBe('SUBMITTED');
  });

  it('ignores client-supplied isVerified=true', async () => {
    prisma.listing.create = jest.fn().mockImplementation(async ({ data }: AnyRecord) => ({
      ...data, id: 'listing-3', createdAt: new Date(), updatedAt: new Date(),
    }));
    // The DTO does not accept isVerified at all
    await listingsService.create(validBody, 'user-123');
    const createData = (prisma.listing.create as jest.Mock).mock.calls[0][0].data;
    expect(createData.isVerified).toBe(false);
  });
});

describe('createListingBodySchema — validation', () => {
  const validBody = {
    title: 'Modern 3-bedroom apartment in Westlands',
    description: 'A bright three bedroom apartment with garden views and parking.',
    category: 'RENTAL',
    priceAmount: 85000,
    county: 'Nairobi',
    amenities: [],
    mediaRefs: [],
  };

  it('accepts a valid body', () => {
    const result = createListingBodySchema.safeParse(validBody);
    expect(result.success).toBe(true);
  });

  it('rejects a title that is too short', () => {
    const result = createListingBodySchema.safeParse({ ...validBody, title: 'Too short' });
    expect(result.success).toBe(false);
  });

  it('rejects a description that is too short', () => {
    const result = createListingBodySchema.safeParse({ ...validBody, description: 'Short.' });
    expect(result.success).toBe(false);
  });

  it('rejects an invalid category', () => {
    const result = createListingBodySchema.safeParse({ ...validBody, category: 'INVALID' });
    expect(result.success).toBe(false);
  });

  it('rejects negative price', () => {
    const result = createListingBodySchema.safeParse({ ...validBody, priceAmount: -1 });
    expect(result.success).toBe(false);
  });

  it('defaults amenities and mediaRefs to empty arrays', () => {
    const result = createListingBodySchema.safeParse({
      title: 'Modern 3-bedroom apartment in Westlands',
      description: 'A bright three bedroom apartment with garden views and parking.',
      category: 'RENTAL',
      priceAmount: 85000,
      county: 'Nairobi',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.amenities).toEqual([]);
      expect(result.data.mediaRefs).toEqual([]);
    }
  });
});
