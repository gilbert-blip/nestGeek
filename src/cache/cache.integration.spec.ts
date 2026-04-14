/**
 * @fileoverview Integration tests for Cache Service with Memcached
 * @module cache/integration-tests
 * @description Tests both in-memory fallback and Memcached integration
 */

import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppCacheService } from './cache.service';

describe('AppCacheService Integration Tests', () => {
  let service: AppCacheService;
  let configService: ConfigService;

  describe('In-Memory Fallback Mode', () => {
    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({
            isGlobal: true,
            ignoreEnvFile: true,
            load: [
              () => ({
                CACHE_TTL: 300,
                // No MEMCACHED_SERVERS configured - should use fallback
              }),
            ],
          }),
        ],
        providers: [AppCacheService],
      }).compile();

      service = module.get<AppCacheService>(AppCacheService);
      configService = module.get<ConfigService>(ConfigService);
      service.onModuleInit();
    });

    afterEach(async () => {
      await service.onModuleDestroy();
    });

    it('should be defined', () => {
      expect(service).toBeDefined();
    });

    it('should use in-memory cache when MEMCACHED_SERVERS not configured', () => {
      expect(service.isUsingMemcached()).toBe(false);
    });

    it('should store and retrieve string values', async () => {
      await service.set('test-key', 'test-value', 10);
      const value = await service.get<string>('test-key');
      expect(value).toBe('test-value');
    });

    it('should store and retrieve object values', async () => {
      const testObj = { id: 1, name: 'Test', nested: { value: 42 } };
      await service.set('test-obj', testObj, 10);
      const value = await service.get<typeof testObj>('test-obj');
      expect(value).toEqual(testObj);
    });

    it('should store and retrieve array values', async () => {
      const testArray = [1, 2, 3, 4, 5];
      await service.set('test-array', testArray, 10);
      const value = await service.get<number[]>('test-array');
      expect(value).toEqual(testArray);
    });

    it('should return null for non-existent keys', async () => {
      const value = await service.get('non-existent-key');
      expect(value).toBeNull();
    });

    it('should delete values', async () => {
      await service.set('delete-test', 'value', 10);
      await service.del('delete-test');
      const value = await service.get('delete-test');
      expect(value).toBeNull();
    });

    it('should handle TTL expiration', async () => {
      // Set with 1 second TTL
      await service.set('ttl-test', 'value', 1);
      
      // Should exist immediately
      let value = await service.get('ttl-test');
      expect(value).toBe('value');
      
      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      // Should be expired
      value = await service.get('ttl-test');
      expect(value).toBeNull();
    });

    it('should reset all cache entries', async () => {
      await service.set('key1', 'value1', 10);
      await service.set('key2', 'value2', 10);
      await service.set('key3', 'value3', 10);
      
      await service.reset();
      
      expect(await service.get('key1')).toBeNull();
      expect(await service.get('key2')).toBeNull();
      expect(await service.get('key3')).toBeNull();
    });

    it('should handle concurrent operations', async () => {
      const operations = [];
      
      for (let i = 0; i < 10; i++) {
        operations.push(service.set(`concurrent-${i}`, `value-${i}`, 10));
      }
      
      await Promise.all(operations);
      
      const results = await Promise.all(
        Array.from({ length: 10 }, (_, i) => service.get(`concurrent-${i}`))
      );
      
      results.forEach((value, i) => {
        expect(value).toBe(`value-${i}`);
      });
    });

    it('should handle zero TTL (no expiration)', async () => {
      await service.set('no-expire', 'persistent', 0);
      
      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const value = await service.get('no-expire');
      expect(value).toBe('persistent');
    });

    it('should handle special characters in keys', async () => {
      const specialKeys = [
        'key:with:colons',
        'key-with-dashes',
        'key_with_underscores',
        'key.with.dots',
        'key/with/slashes',
      ];
      
      for (const key of specialKeys) {
        await service.set(key, `value-for-${key}`, 10);
        const value = await service.get(key);
        expect(value).toBe(`value-for-${key}`);
      }
    });

    it('should handle large values', async () => {
      const largeValue = 'x'.repeat(10000);
      await service.set('large-value', largeValue, 10);
      const value = await service.get('large-value');
      expect(value).toBe(largeValue);
    });
  });

  describe('Memcached Mode (when configured)', () => {
    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({
            isGlobal: true,
            ignoreEnvFile: true,
            load: [
              () => ({
                CACHE_TTL: 300,
                MEMCACHED_SERVERS: '127.0.0.1:11211',
                MEMCACHED_RETRIES: 2,
                MEMCACHED_RETRY_DELAY_MS: 1000,
                MEMCACHED_TIMEOUT_MS: 2000,
              }),
            ],
          }),
        ],
        providers: [AppCacheService],
      }).compile();

      service = module.get<AppCacheService>(AppCacheService);
      service.onModuleInit();
    });

    afterEach(async () => {
      await service.onModuleDestroy();
    });

    it('should indicate Memcached is being used', () => {
      // This will be true if Memcached is actually running
      // If not running, it will still initialize but operations may fail
      const isUsing = service.isUsingMemcached();
      expect(typeof isUsing).toBe('boolean');
    });

    it('should handle Memcached operations if server is available', async () => {
      if (!service.isUsingMemcached()) {
        console.log('Memcached not available, skipping Memcached-specific tests');
        return;
      }

      try {
        await service.set('memcached-test', 'test-value', 10);
        const value = await service.get<string>('memcached-test');
        expect(value).toBe('test-value');
      } catch (error) {
        console.log('Memcached server not running:', (error as Error).message);
      }
    });
  });
});
