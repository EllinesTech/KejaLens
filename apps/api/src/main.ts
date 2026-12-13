import 'reflect-metadata';
import { getEnv } from './config/env';

// Validate environment variables before anything else.
const env = getEnv();

import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './modules/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: true }),
  );
  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: env.WEB_ORIGIN?.split(',') ?? ['http://localhost:3000'],
  });
  await app.listen(env.API_PORT, '0.0.0.0');
}
bootstrap();
