/**
 * @fileoverview Memcached Cache Module for NestJS
 * @module cache
 * @description Provides distributed caching using Memcached
 */

import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppCacheService } from './cache.service';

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
  imports: [ConfigModule],
  providers: [
    AppCacheService,
    ConfigService,
  ],
  exports: [AppCacheService],
})
export class CacheModule {}
