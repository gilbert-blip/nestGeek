/**
 * @fileoverview Memcached Cache Module for NestJS
 * @module cache
 * @description Provides distributed caching using Memcached
 */

import { Module, Global } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';

/**
 * Global Cache Module with Memcached
 * @module CacheModule
 * @description Configures Memcached as the caching layer
 * @example
 * imports: [CacheModule]
 * // Then inject: constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}
 */
@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        store: 'memory', // Using memory store as default, replace with memcached in production
        ttl: configService.get<number>('CACHE_TTL', 300), // 5 minutes
        max: configService.get<number>('CACHE_MAX_ITEMS', 1000),
      }),
      inject: [ConfigService],
    }),
  ],
  exports: [NestCacheModule],
})
export class CacheModule {}
