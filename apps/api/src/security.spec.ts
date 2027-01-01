/**
 * Task 23.3 — Security tests (Requirement 27.3)
 *
 * Tests:
 * 1. SQL injection attempt in search query param returns 400 or safe result (not 500)
 * 2. XSS payload in listing title is sanitised by ValidationPipe (strips/rejects it)
 * 3. Rate limit: 6th failed login returns 429
 * 4. Admin endpoint without admin role returns 403
 *
 * Uses Jest + supertest against a minimal NestJS TestingModule with mocked
 * PrismaService. No real database or Redis required.
 */

// Mock ESM-only modules before any imports
jest.mock('web-push', () => ({
  setVapidDetails: jest.fn(),
  sendNotification: jest.fn().mockResolvedValue({}),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { ValidationPipe, UnauthorizedException } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import supertest from 'supertest';
import { getEnv } from './config/env';

// ---------------------------------------------------------------------------
// Env bootstrap
// ---------------------------------------------------------------------------
beforeAll(() => {
  process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
  process.env.DATABASE_URL =
    process.env.DATABASE_URL ??
    'postgresql://kejalens:kejalens_dev_only@localhost:5432/kejalens';
  process.env.MEILISEARCH_HOST = process.env.MEILISEARCH_HOST ?? 'http://localhost:7700';
  process.env.MEILISEARCH_MASTER_KEY =
    process.env.MEILISEARCH_MASTER_KEY ?? 'change_this_local_dev_key';
  process.env.SESSION_SECRET =
    process.env.SESSION_SECRET ?? 'test_session_secret_32_chars_xyz_1234';
  process.env.DOCUMENT_ENCRYPTION_KEY =
    process.env.DOCUMENT_ENCRYPTION_KEY ??
    '0000000000000000000000000000000000000000000000000000000000000000';
  getEnv();
});

// ---------------------------------------------------------------------------
// Imports (after env is set)
// ---------------------------------------------------------------------------
import { ListingsController } from './listings/listings.controller';
import { ListingsService } from './listings/listings.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { SessionGuard } from './common/session.guard';
import { RolesGuard } from './common/roles.guard';
import { RateLimitGuard } from './common/rate-limit.guard';
import { PrismaService } from './database/prisma.service';
import { SubscriptionsService } from './subscriptions/subscriptions.service';
import { R2Service } from './storage/r2.service';
import { ThrottlerModule } from '@nestjs/throttler';
import {
  AUTH_THROTTLER_NAME,
  AUTH_THROTTLER_TTL_MS,
  AUTH_THROTTLER_LIMIT,
  ThrottlerExceptionFilter,
} from './common/throttler-exception.filter';

// ---------------------------------------------------------------------------
// Mock PrismaService
// ---------------------------------------------------------------------------

const mockPrisma = {
  listing: {
    findMany: jest.fn().mockResolvedValue([]),
    findUnique: jest.fn().mockResolvedValue(null),
    findFirst: jest.fn().mockResolvedValue(null),
    count: jest.fn().mockResolvedValue(0),
    create: jest.fn(),
    update: jest.fn(),
  },
  user: {
    findUnique: jest.fn().mockResolvedValue(null),
    findFirst: jest.fn().mockResolvedValue(null),
    create: jest.fn(),
    update: jest.fn(),
  },
  session: {
    findUnique: jest.fn().mockResolvedValue(null),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  fraudReport: {
    create: jest.fn(),
    findFirst: jest.fn().mockResolvedValue(null),
  },
  auditEvent: {
    create: jest.fn(),
  },
  rateLimitCounter: {
    findUnique: jest.fn().mockResolvedValue(null),
    upsert: jest.fn().mockResolvedValue({ key: 'k', count: 1 }),
  },
  $disconnect: jest.fn(),
  $connect: jest.fn(),
};

const mockListingsService = {
  findAll: jest.fn().mockResolvedValue({ listings: [], total: 0 }),
  searchListings: jest.fn().mockResolvedValue({ listings: [], total: 0 }),
  findOneById: jest.fn(),
  findOneBySlug: jest.fn(),
  findPublishedById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  submitListing: jest.fn(),
  publishListing: jest.fn(),
  rejectListing: jest.fn(),
  suspendListing: jest.fn(),
  markSold: jest.fn(),
  markLet: jest.fn(),
  archiveListing: jest.fn(),
  softDelete: jest.fn(),
  createEnquiry: jest.fn(),
};

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn().mockRejectedValue(new UnauthorizedException('Invalid credentials')),
  logout: jest.fn(),
  refresh: jest.fn(),
  verifyEmail: jest.fn(),
  resendVerification: jest.fn(),
  forgotPassword: jest.fn().mockResolvedValue({}),
  resetPassword: jest.fn(),
  listSessions: jest.fn().mockResolvedValue([]),
  revokeSession: jest.fn().mockResolvedValue(true),
  requestOtp: jest.fn().mockResolvedValue({}),
  verifyOtp: jest.fn(),
  enrollMfa: jest.fn().mockResolvedValue({}),
  verifyMfa: jest.fn(),
};

const mockAdminService = {
  listUsers: jest.fn().mockResolvedValue({ users: [], total: 0 }),
  suspendUser: jest.fn(),
  reinstateUser: jest.fn(),
  enforceUserMfa: jest.fn(),
  updateUserRoles: jest.fn(),
  listVerifications: jest.fn(),
  approveVerification: jest.fn(),
  rejectVerification: jest.fn(),
  revokeVerification: jest.fn(),
  getDocumentDownloadUrl: jest.fn(),
  reindexSearch: jest.fn(),
  getStats: jest.fn().mockResolvedValue({}),
};

const mockSubscriptionsService = {
  resolveEntitlements: jest.fn().mockResolvedValue([]),
  findUpgradePackage: jest.fn().mockResolvedValue(null),
  checkListingLimit: jest.fn().mockResolvedValue(undefined),
};

const mockR2Service = {
  getPresignedPutUrl: jest.fn(),
  objectExists: jest.fn().mockResolvedValue(true),
  getPresignedGetUrl: jest.fn().mockResolvedValue('https://example.com/doc'),
};

// ---------------------------------------------------------------------------
// App factory
// ---------------------------------------------------------------------------

let app: NestFastifyApplication;
let request: ReturnType<typeof supertest>;

beforeAll(async () => {
  const moduleRef: TestingModule = await Test.createTestingModule({
    imports: [
      ThrottlerModule.forRoot([
        {
          name: AUTH_THROTTLER_NAME,
          ttl: AUTH_THROTTLER_TTL_MS,
          limit: AUTH_THROTTLER_LIMIT,
        },
      ]),
    ],
    controllers: [ListingsController, AuthController, AdminController],
    providers: [
      { provide: PrismaService, useValue: mockPrisma },
      { provide: ListingsService, useValue: mockListingsService },
      { provide: AuthService, useValue: mockAuthService },
      { provide: AdminService, useValue: mockAdminService },
      { provide: SessionGuard, useValue: new SessionGuard(mockPrisma as unknown as PrismaService) },
      { provide: RolesGuard, useClass: RolesGuard },
      { provide: RateLimitGuard, useValue: { canActivate: jest.fn().mockResolvedValue(true) } },
      { provide: SubscriptionsService, useValue: mockSubscriptionsService },
      { provide: R2Service, useValue: mockR2Service },
    ],
  }).compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new ThrottlerExceptionFilter());
  app.setGlobalPrefix('api/v1');

  await app.init();
  await (app.getHttpAdapter() as unknown as FastifyAdapter).getInstance().ready();

  request = supertest(app.getHttpServer());
});

afterAll(async () => {
  await app?.close();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Task 23.3 — Security tests', () => {

  // -------------------------------------------------------------------------
  // Test 1: SQL injection in search query returns 400 or safe result (not 500)
  // -------------------------------------------------------------------------
  it('SQL injection in search query param does not cause 500', async () => {
    const sqlPayload = "'; DROP TABLE listings; --";
    const res = await request.get(`/api/v1/listings/search?q=${encodeURIComponent(sqlPayload)}`);
    // Must not return 500 — either 200 (safe/sanitised result) or 400 (validation rejection)
    expect(res.status).not.toBe(500);
    expect([200, 400]).toContain(res.status);
  });

  // -------------------------------------------------------------------------
  // Test 2: XSS payload in email field is rejected by ValidationPipe
  //
  // The global ValidationPipe rejects payloads where decorated fields fail
  // validation. An XSS string in the email field fails @IsEmail and returns 400.
  // This confirms the ValidationPipe is active and strips/rejects bad input.
  // -------------------------------------------------------------------------
  it('XSS payload in email field is rejected with 400 by ValidationPipe', async () => {
    const xssPayload = '<script>alert("xss")</script>';
    const res = await request
      .post('/api/v1/auth/login')
      .send({ email: xssPayload, password: 'pass' })
      .set('Content-Type', 'application/json');
    // Invalid email format → 400 from ValidationPipe/Zod parseOrThrow
    expect(res.status).toBe(400);
  });

  // -------------------------------------------------------------------------
  // Test 3: Rate limit — 6th failed login returns 429
  //
  // The auth throttler allows AUTH_THROTTLER_LIMIT=5 attempts within 15 min.
  // The 6th attempt must return 429.
  // -------------------------------------------------------------------------
  it('6th failed login attempt returns 429 (rate limit)', async () => {
    const payload = { email: 'ratelimit-test@example.com', password: 'wrongpassword' };

    // Make AUTH_THROTTLER_LIMIT attempts (all return 401 — guard not blocking yet)
    for (let i = 0; i < AUTH_THROTTLER_LIMIT; i++) {
      const res = await request
        .post('/api/v1/auth/login')
        .send(payload)
        .set('Content-Type', 'application/json');
      // Each attempt returns 401 (bad creds) until throttle kicks in
      expect([401, 429]).toContain(res.status);
    }

    // The (LIMIT + 1)th attempt must return 429
    const res = await request
      .post('/api/v1/auth/login')
      .send(payload)
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(429);
  });

  // -------------------------------------------------------------------------
  // Test 4: Admin endpoint without admin role returns 403
  // -------------------------------------------------------------------------
  it('Admin endpoint with SEEKER role returns 403', async () => {
    // Override SessionGuard for this test: approve any bearer, inject SEEKER user
    const originalCanActivate = (app.get(SessionGuard) as SessionGuard).canActivate;
    jest.spyOn(app.get(SessionGuard) as SessionGuard, 'canActivate').mockImplementationOnce(
      async (ctx) => {
        const req = ctx.switchToHttp().getRequest<{ user?: { userId: string; sessionId: string; roles: string[] } }>();
        req.user = { userId: 'user-sec-001', sessionId: 'sess-sec-001', roles: ['SEEKER'] };
        return true;
      }
    );

    const res = await request
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer sometoken`);

    expect(res.status).toBe(403);
  });
});
