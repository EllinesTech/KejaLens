import 'reflect-metadata';
import { getEnv } from './config/env';
import { resolvePort } from './config/resolve-port';
// Validate environment variables before anything else.
const env = getEnv();

import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyHelmet from '@fastify/helmet';
import fastifyMultipart from '@fastify/multipart';
import type { FastifyRequest } from 'fastify';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './modules/app.module';
import { ThrottlerExceptionFilter } from './common/throttler-exception.filter';
import { CsrfMiddleware } from './common/csrf.middleware';
import { resolveTrustProxy } from './common/proxy-trust';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      logger: true,
      bodyLimit: 1_048_576,
      trustProxy: resolveTrustProxy(env.TRUSTED_PROXIES),
    }),
  );

  // Warn operators that rate-limit IP bucketing will use the Cloudflare edge IP
  // (not the client IP) if TRUSTED_PROXIES is not configured in production.
  if (env.NODE_ENV === 'production' && !env.TRUSTED_PROXIES) {
    new Logger('Bootstrap').warn(
      '[bootstrap] WARNING: TRUSTED_PROXIES is not set. ' +
        'trustProxy defaults to false, so req.ip is the socket address. ' +
        'On a Cloudflare-fronted deployment this will be the Cloudflare edge IP, ' +
        'causing rate-limit counters to be shared across all requests from that edge node. ' +
        'Set TRUSTED_PROXIES to the Cloudflare IP ranges to enable per-client IP bucketing.',
    );
  }

  // Keep the raw request body available for provider webhook signature checks
  // (Paystack HMAC-SHA512, PayPal verify-webhook-signature) while still handing
  // NestJS the parsed JSON body.
  const fastifyInstance = app.getHttpAdapter().getInstance();
  fastifyInstance.addContentTypeParser(
    'application/json',
    { parseAs: 'buffer' },
    (req, body, done) => {
      const buffer = body as Buffer;
      (req as unknown as FastifyRequest & { rawBody?: Buffer }).rawBody = buffer;
      if (buffer.length === 0) {
        done(null, {});
        return;
      }
      try {
        done(null, JSON.parse(buffer.toString('utf8')));
      } catch (err) {
        done(err as Error, undefined);
      }
    },
  );

  // Global validation: strip unknown fields (whitelist) and reject requests
  // that contain properties not in any DTO (forbidNonWhitelisted).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.register(fastifyHelmet as never, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
      },
    },
  });

  await app.register(fastifyCookie as never, {
    secret: env.SESSION_SECRET,
  });

  // Register multipart for file uploads (POST /verification/documents).
  // Individual field size limits are enforced inside the handler.
  await app.register(fastifyMultipart as never, {
    limits: {
      files: 5,
      fileSize: 10 * 1024 * 1024, // 10 MB per file
    },
  });

  // All routes versioned under /api/v1 via global prefix.
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new ThrottlerExceptionFilter());

  // CSRF double-submit cookie protection for all state-mutating routes.
  // Registered as a Fastify lifecycle hook rather than `app.use` middleware:
  // Nest's fastify adapter routes `app.use` handlers through @fastify/middie,
  // which only exposes the raw Node req/res (no req.cookies / reply.setCookie),
  // so the CsrfMiddleware contract requires the real FastifyRequest/Reply here.
  // The hook is added after the @fastify/cookie registration so its onRequest
  // cookie parsing runs first, and before app.init()/listen so every route
  // captures it.
  const csrf = new CsrfMiddleware();
  fastifyInstance.addHook('onRequest', (req, reply, done) => {
    try {
      csrf.use(req, reply, done);
    } catch (err) {
      done(err as Error);
    }
  });

  // CORS: WEB_ORIGIN is the authoritative allowlist (comma-separated) for the
  // deployed API. The fallback keeps local development working and also admits
  // the production site origin, so credentialed fetches (report submits,
  // saved-properties) pass preflight even when the deployment variable is
  // unset. See docs/OPERATIONS.md — WEB_ORIGIN must include
  // https://kejalens.ellines.co.ke in production.
  const corsOrigins = env.WEB_ORIGIN?.split(',') ?? [
    'http://localhost:3000',
    'https://kejalens.ellines.co.ke',
  ];
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  // Swagger / OpenAPI — available at /api/v1/docs in non-production environments.
  if (env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('KejaLens API')
      .setDescription('KejaLens property marketplace API')
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth('kejalens_refresh')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/v1/docs', app, document);
  }

  await app.listen(resolvePort(), '0.0.0.0');
}

bootstrap();
