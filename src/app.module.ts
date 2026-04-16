/**
 * @fileoverview Root Nest module — config, cache, security, throttling, auth, users, articles, DB.
 * @description Runtime wiring for guards/interceptors. For manual Swagger authorization testing steps,
 * @see {@link ./docs/swagger-authorization-and-modules.guide}
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { CacheModule } from './cache/cache.module';
import { SecurityModule } from './security/security.module';
import { EncryptionModule } from './encryption/encryption.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ArticlesModule } from './articles/articles.module';
import { DatabaseModule } from './database/database.module';
import { UserPiiModule } from './user-pii/user-pii.module';
import { AppThrottlerGuard } from './security/guards/app-throttler.guard';
import { TieredSecurityGuard } from './security/guards/tiered-security.guard';
import { ReplayProtectionInterceptor } from './security/interceptors/replay-protection.interceptor';

/**
 * Application Root Module
 * @class AppModule
 * @description Configures all application modules with enterprise security
 */
@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      cache: true,
    }),

    // Caching Layer
    CacheModule,

    // Security Layer (JWE, Replay, Fingerprint, Tiered Access)
    SecurityModule,

    // Envelope Encryption (DEK/KEK pattern)
    EncryptionModule.forRoot({
      provider: 'aws-kms',
      isGlobal: true,
    }),

    // DOS Prevention (Throttler)
    ThrottlerModule.forRoot([{
      ttl: parseInt(process.env.THROTTLE_TTL) || 60,
      limit: parseInt(process.env.THROTTLE_LIMIT) || 10,
    }]),

    // Feature Modules
    DatabaseModule,
    AuthModule,
    UsersModule,
    ArticlesModule,
    UserPiiModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AppThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: TieredSecurityGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ReplayProtectionInterceptor,
    },
  ],
})
export class AppModule { }
