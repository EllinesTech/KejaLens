/**
 * Task 23.2 — API endpoint integration tests (Requirement 27.2)
 *
 * Uses Jest + supertest against a minimal NestJS TestingModule with mocked
 * PrismaService. No real database, Meilisearch, or Redis required.
 *
 * Covered:
 * - GET /api/v1/listings returns 200 with array
 * - GET /api/v1/listings/search returns 200
 * - POST /api/v1/auth/login with bad credentials returns 401
 * - POST /api/v1/listings without auth returns 401
 * - GET /api/v1/listings/:id with unknown id returns 404
 * - POST /api/v1/fraud-reports without auth returns 401
 * - CSRF double-submit coverage (Task DEF-002):
 *   - GET /api/v1/csrf-token issues a token and sets the csrf_token cookie
 *   - POST with a matching cookie/header pair reaches the controller
 *   - POST without the header / with a wrong header is rejected as CSRF
 *   - PATCH/PUT/DELETE without CSRF headers are rejected as CSRF
 *   - GET requests keep working with no CSRF headers
 *   - DELETE with a valid CSRF pair but no session stays auth-rejected
 */

// Mock ESM-only modules before any imports
jest.mock('web-push', () => ({
  setVapidDetails: jest.fn(),
  sendNotification: jest.fn().mockResolvedValue({}),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { ValidationPipe, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import fastifyCookie from '@fastify/cookie';
import supertest from 'supertest';
import { getEnv } from './config/env';

// ---------------------------------------------------------------------------
// Env bootstrap (must run before any module import that calls getEnv())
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
// Controller / service imports (after env is set)
// ---------------------------------------------------------------------------
import { ListingsController } from './listings/listings.controller';
import { ListingsService } from './listings/listings.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { ReportsController } from './reports/reports.controller';
import { ReportsService } from './reports/reports.service';
import { AccountsController } from './accounts/accounts.controller';
import { AccountsService } from './accounts/accounts.service';
import { SessionGuard } from './common/session.guard';
import { CsrfMiddleware } from './common/csrf.middleware';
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
  findOneById: jest.fn().mockRejectedValue(new NotFoundException('Listing not found')),
  findOneBySlug: jest.fn().mockRejectedValue(new NotFoundException('Listing not found')),
  findPublishedById: jest.fn().mockRejectedValue(new NotFoundException('Listing not found')),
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

const mockReportsService = {
  createReport: jest.fn().mockResolvedValue({ id: 'report-1' }),
  submitFraudReport: jest.fn().mockResolvedValue({ id: 'fraud-1' }),
  listReports: jest.fn().mockResolvedValue({ items: [], total: 0 }),
  actionReport: jest.fn().mockResolvedValue({}),
};

const mockSubscriptionsService = {
  resolveEntitlements: jest.fn().mockResolvedValue([]),
  findUpgradePackage: jest.fn().mockResolvedValue(null),
  checkListingLimit: jest.fn().mockResolvedValue(undefined),
};

const mockR2Service = {
  getPresignedPutUrl: jest.fn(),
  objectExists: jest.fn().mockResolvedValue(true),
};

// DEF-003 — accounts service mock backing the real saved-property routes
// (GET/POST/DELETE /api/v1/me/saved-properties[/:listingId]). Only the
// saved-property methods are populated; the routes under test never reach the
// service because the session guard rejects the unauthenticated requests.
const mockAccountsService = {
  getSavedProperties: jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }),
  saveProperty: jest.fn().mockResolvedValue({ id: 'sp-1' }),
  unsaveProperty: jest.fn().mockResolvedValue(undefined),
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
    controllers: [ListingsController, AuthController, ReportsController, AccountsController],
    providers: [
      { provide: PrismaService, useValue: mockPrisma },
      { provide: ListingsService, useValue: mockListingsService },
      { provide: AuthService, useValue: mockAuthService },
      { provide: ReportsService, useValue: mockReportsService },
      { provide: AccountsService, useValue: mockAccountsService },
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
  app.setGlobalPrefix('api/v1');

  // CSRF double-submit wiring, mirroring main.ts: @fastify/cookie supplies the
  // cookie parsing/serialisation the middleware relies on, then the CSRF
  // checks run as a Fastify onRequest hook (added before app.init() so every
  // route captures it) ahead of all controllers and guards.
  await app.register(fastifyCookie as never, {
    secret: process.env.SESSION_SECRET,
  });
  const csrf = new CsrfMiddleware();
  const fastifyInstance = app.getHttpAdapter().getInstance();
  fastifyInstance.addHook('onRequest', (req, reply, done) => {
    try {
      csrf.use(req, reply, done);
    } catch (err) {
      done(err as Error);
    }
  });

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

describe('Task 23.2 — API endpoint integration tests', () => {

  // -------------------------------------------------------------------------
  // CSRF token acquisition (DEF-002): GET /api/v1/csrf-token
  // -------------------------------------------------------------------------
  let csrfToken = '';
  let csrfCookie = '';

  it('GET /api/v1/csrf-token returns 200 with a token and sets the csrf_token cookie', async () => {
    const res = await request.get('/api/v1/csrf-token');
    expect(res.status).toBe(200);
    const token = res.body?.csrfToken;
    expect(typeof token).toBe('string');
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    const setCookieHeaders = res.headers['set-cookie'] as string[] | string;
    const cookieList = Array.isArray(setCookieHeaders)
      ? setCookieHeaders
      : [String(setCookieHeaders)];
    const pair = cookieList.find((c) => c.startsWith('csrf_token='));
    expect(pair).toBeDefined();
    const cookieValue = pair!.split(';')[0];
    expect(cookieValue).toBe(`csrf_token=${token}`);

    csrfToken = token;
    csrfCookie = cookieValue;
  });

  // -------------------------------------------------------------------------
  // GET /api/v1/listings returns 200 with array
  // -------------------------------------------------------------------------
  it('GET /api/v1/listings returns 200 with array shape and no CSRF headers required', async () => {
    const res = await request.get('/api/v1/listings');
    expect(res.status).toBe(200);
    const body = res.body;
    expect(body).toBeDefined();
    // Either { listings: [], total: 0 } or [] shape is acceptable
    if (Array.isArray(body)) {
      expect(Array.isArray(body)).toBe(true);
    } else {
      expect(body).toHaveProperty('listings');
      expect(Array.isArray(body.listings)).toBe(true);
    }
  });

  // -------------------------------------------------------------------------
  // GET /api/v1/listings/search returns 200
  // -------------------------------------------------------------------------
  it('GET /api/v1/listings/search returns 200', async () => {
    const res = await request.get('/api/v1/listings/search');
    expect(res.status).toBe(200);
  });

  // -------------------------------------------------------------------------
  // POST /api/v1/auth/login with bad credentials returns 401 (CSRF pair sent,
  // so the request must reach the auth controller, not be CSRF-rejected)
  // -------------------------------------------------------------------------
  it('POST /api/v1/auth/login with a valid CSRF pair and bad credentials returns auth 401', async () => {
    const res = await request
      .post('/api/v1/auth/login')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'nobody@example.com', password: 'wrongpassword' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBeDefined();
    expect(res.body.message).not.toBe('CSRF token mismatch');
    expect(res.body.message).toBe('Invalid credentials');
  });

  // -------------------------------------------------------------------------
  // POST /api/v1/auth/login without the X-CSRF-Token header is CSRF-rejected
  // -------------------------------------------------------------------------
  it('POST /api/v1/auth/login with the cookie but no X-CSRF-Token header returns the CSRF 401', async () => {
    const res = await request
      .post('/api/v1/auth/login')
      .set('Cookie', csrfCookie)
      .send({ email: 'nobody@example.com', password: 'wrongpassword' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBe('CSRF token mismatch');
  });

  // -------------------------------------------------------------------------
  // POST /api/v1/auth/login with a wrong X-CSRF-Token header is CSRF-rejected
  // -------------------------------------------------------------------------
  it('POST /api/v1/auth/login with a wrong X-CSRF-Token header returns the CSRF 401', async () => {
    const res = await request
      .post('/api/v1/auth/login')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', 'f'.repeat(64))
      .send({ email: 'nobody@example.com', password: 'wrongpassword' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBe('CSRF token mismatch');
  });

  // -------------------------------------------------------------------------
  // POST /api/v1/listings without auth returns 401 (CSRF pair sent, so the
  // rejection must come from the session guard, not from CSRF)
  // -------------------------------------------------------------------------
  it('POST /api/v1/listings with a valid CSRF pair but no session returns auth 401', async () => {
    const res = await request
      .post('/api/v1/listings')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ title: 'Test Listing' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBeDefined();
    expect(res.body.message).not.toBe('CSRF token mismatch');
    expect(res.body.message).toBe('Authentication required');
  });

  // -------------------------------------------------------------------------
  // POST /api/v1/listings without CSRF headers is rejected by the middleware
  // -------------------------------------------------------------------------
  it('POST /api/v1/listings without CSRF headers returns the CSRF 401', async () => {
    const res = await request
      .post('/api/v1/listings')
      .send({ title: 'Test Listing' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBe('CSRF token mismatch');
  });

  // -------------------------------------------------------------------------
  // GET /api/v1/listings/:id with unknown id returns 404
  // -------------------------------------------------------------------------
  it('GET /api/v1/listings/:id with unknown id returns 404', async () => {
    const res = await request.get('/api/v1/listings/nonexistent-listing-id-xyz');
    expect(res.status).toBe(404);
  });

  // -------------------------------------------------------------------------
  // POST /api/v1/fraud-reports without auth returns 401 (CSRF pair sent)
  // -------------------------------------------------------------------------
  it('POST /api/v1/fraud-reports with a valid CSRF pair but no session returns auth 401', async () => {
    const res = await request
      .post('/api/v1/fraud-reports')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ listingId: 'some-id', reason: 'Fake listing' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBeDefined();
    expect(res.body.message).not.toBe('CSRF token mismatch');
    expect(res.body.message).toBe('Authentication required');
  });

  // -------------------------------------------------------------------------
  // PATCH /api/v1/listings/:id without CSRF headers is CSRF-rejected
  // -------------------------------------------------------------------------
  it('PATCH /api/v1/listings/:id without CSRF headers returns the CSRF 401', async () => {
    const res = await request
      .patch('/api/v1/listings/some-id')
      .send({ title: 'Updated Listing' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBe('CSRF token mismatch');
  });

  // -------------------------------------------------------------------------
  // PUT /api/v1/listings/:id without CSRF headers is CSRF-rejected
  // -------------------------------------------------------------------------
  it('PUT /api/v1/listings/:id without CSRF headers returns the CSRF 401', async () => {
    const res = await request
      .put('/api/v1/listings/some-id')
      .send({ title: 'Updated Listing' })
      .set('Content-Type', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBe('CSRF token mismatch');
  });

  // -------------------------------------------------------------------------
  // DELETE /api/v1/listings/:id without CSRF headers is CSRF-rejected
  // -------------------------------------------------------------------------
  it('DELETE /api/v1/listings/:id without CSRF headers returns the CSRF 401', async () => {
    const res = await request.delete('/api/v1/listings/some-id');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBe('CSRF token mismatch');
  });

  // -------------------------------------------------------------------------
  // DELETE /api/v1/auth/sessions/:id with a valid CSRF pair but no session
  // cookie stays auth-rejected (no CSRF bypass of authentication)
  // -------------------------------------------------------------------------
  it('DELETE /api/v1/auth/sessions/:id with a valid CSRF pair but no session returns auth 401', async () => {
    const res = await request
      .delete('/api/v1/auth/sessions/some-id')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken);
    expect(res.status).toBe(401);
    expect(res.body?.message).toBeDefined();
    expect(res.body.message).not.toBe('CSRF token mismatch');
    expect(res.body.message).toBe('Authentication required');
  });

  // -------------------------------------------------------------------------
  // DEF-003 — saved-property routes exist at /api/v1/me/saved-properties and
  // enforce CSRF (mutations) and the session guard (all of them).
  // -------------------------------------------------------------------------
  it('GET /api/v1/me/saved-properties without a session returns auth 401 (route exists)', async () => {
    const res = await request.get('/api/v1/me/saved-properties');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBeDefined();
    expect(res.body.message).not.toBe('CSRF token mismatch');
    expect(res.body.message).toBe('Authentication required');
  });

  it('POST /api/v1/me/saved-properties/:listingId without CSRF headers returns the CSRF 401', async () => {
    const res = await request.post('/api/v1/me/saved-properties/lst_9');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBe('CSRF token mismatch');
  });

  it('POST /api/v1/me/saved-properties/:listingId with a valid CSRF pair but no session returns auth 401', async () => {
    const res = await request
      .post('/api/v1/me/saved-properties/lst_9')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken);
    expect(res.status).toBe(401);
    expect(res.body?.message).toBeDefined();
    expect(res.body.message).not.toBe('CSRF token mismatch');
    expect(res.body.message).toBe('Authentication required');
    expect(mockAccountsService.saveProperty).not.toHaveBeenCalled();
  });

  it('DELETE /api/v1/me/saved-properties/:listingId without CSRF headers returns the CSRF 401', async () => {
    const res = await request.delete('/api/v1/me/saved-properties/lst_9');
    expect(res.status).toBe(401);
    expect(res.body?.message).toBe('CSRF token mismatch');
  });

  it('DELETE /api/v1/me/saved-properties/:listingId with a valid CSRF pair but no session returns auth 401', async () => {
    const res = await request
      .delete('/api/v1/me/saved-properties/lst_9')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken);
    expect(res.status).toBe(401);
    expect(res.body?.message).toBeDefined();
    expect(res.body.message).not.toBe('CSRF token mismatch');
    expect(res.body.message).toBe('Authentication required');
    expect(mockAccountsService.unsaveProperty).not.toHaveBeenCalled();
  });
});
