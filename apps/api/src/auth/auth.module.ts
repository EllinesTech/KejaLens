import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import {
  AUTH_THROTTLER_LIMIT,
  AUTH_THROTTLER_NAME,
  AUTH_THROTTLER_TTL_MS,
} from '../common/throttler-exception.filter';

/**
 * In-memory throttler storage. TODO-redis: swap for a shared distributed store
 * if/when Redis is introduced; no Redis dependency exists in this repo today.
 */
@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: AUTH_THROTTLER_NAME,
        ttl: AUTH_THROTTLER_TTL_MS,
        limit: AUTH_THROTTLER_LIMIT,
      },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
