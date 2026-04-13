import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { CacheModule } from './cache/cache.module';
import { SecurityModule } from './security/security.module';
import { TieredSecurityGuard } from './security/guards/tiered-security.guard';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ArticlesModule } from './articles/articles.module';
import { DatabaseModule } from './database/database.module';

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
  ],
  providers: [
    // Global security guard
    {
      provide: APP_GUARD,
      useClass: TieredSecurityGuard,
    },
  ],
})
export class AppModule {}
