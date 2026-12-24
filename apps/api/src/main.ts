import 'reflect-metadata';
import { getEnv } from './config/env';
// Validate environment variables before anything else.
const env = getEnv();

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyHelmet from '@fastify/helmet';
import { AppModule } from './modules/app.module';
import { ThrottlerExceptionFilter } from './common/throttler-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: true, bodyLimit: 1_048_576, trustProxy: true }),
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

  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new ThrottlerExceptionFilter());

  app.enableCors({
    origin: env.WEB_ORIGIN?.split(',') ?? ['http://localhost:3000'],
    credentials: true,
  });

  await app.listen(env.API_PORT, '0.0.0.0');
}

bootstrap();
