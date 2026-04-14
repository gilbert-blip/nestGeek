import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Memcached from 'memcached';

interface MemoryEntry {
  value: unknown;
  expiresAt: number | null;
}

@Injectable()
export class AppCacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AppCacheService.name);
  private readonly fallbackStore = new Map<string, MemoryEntry>();
  private readonly defaultTtlSeconds: number;
  private memcachedClient: Memcached | null = null;
  private memcachedEnabled = false;

  constructor(private readonly configService: ConfigService) {
    this.defaultTtlSeconds = parseInt(this.configService.get<string>('CACHE_TTL', '300'), 10);
  }

  onModuleInit(): void {
    const servers = this.configService.get<string>('MEMCACHED_SERVERS');

    if (!servers) {
      this.logger.warn('MEMCACHED_SERVERS not configured. Falling back to in-memory cache.');
      return;
    }

    this.memcachedClient = new Memcached(
      servers,
      {
        retries: parseInt(this.configService.get<string>('MEMCACHED_RETRIES', '2'), 10),
        retry: parseInt(this.configService.get<string>('MEMCACHED_RETRY_DELAY_MS', '1000'), 10),
        remove: this.configService.get<string>('MEMCACHED_REMOVE_FAILED_SERVERS', 'true') === 'true',
        timeout: parseInt(this.configService.get<string>('MEMCACHED_TIMEOUT_MS', '2000'), 10),
        failOverServers: [],
      },
    );
    this.memcachedEnabled = true;
    this.logger.log(`Memcached cache enabled for servers: ${servers}`);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.memcachedClient) {
      this.memcachedClient.end();
      this.memcachedClient = null;
    }
    this.fallbackStore.clear();
  }

  isUsingMemcached(): boolean {
    return this.memcachedEnabled && !!this.memcachedClient;
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.memcachedClient) {
      return new Promise<T | null>((resolve, reject) => {
        this.memcachedClient?.get(key, (error, data) => {
          if (error) {
            reject(error);
            return;
          }

          if (data === undefined || data === null) {
            resolve(null);
            return;
          }

          try {
            resolve(JSON.parse(data as string) as T);
          } catch {
            resolve(data as T);
          }
        });
      });
    }

    const entry = this.fallbackStore.get(key);
    if (!entry) {
      return null;
    }

    if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
      this.fallbackStore.delete(key);
      return null;
    }

    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number = this.defaultTtlSeconds): Promise<void> {
    if (this.memcachedClient) {
      await new Promise<void>((resolve, reject) => {
        this.memcachedClient?.set(key, JSON.stringify(value), ttlSeconds, (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
      return;
    }

    this.fallbackStore.set(key, {
      value,
      expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null,
    });
  }

  async del(key: string): Promise<void> {
    if (this.memcachedClient) {
      await new Promise<void>((resolve, reject) => {
        this.memcachedClient?.del(key, (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
      return;
    }

    this.fallbackStore.delete(key);
  }

  async reset(): Promise<void> {
    if (this.memcachedClient) {
      await new Promise<void>((resolve, reject) => {
        this.memcachedClient?.flush((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
      return;
    }

    this.fallbackStore.clear();
  }
}
