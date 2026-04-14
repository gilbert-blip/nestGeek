/**
 * @fileoverview Replay Attack Prevention Service using nonce/timestamp validation
 * @module security/replay
 * @description Prevents replay attacks by tracking nonces with TTL-based expiration
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppCacheService } from '../cache/cache.service';
import { randomUUID } from 'crypto';

/**
 * Interface for nonce entry in the store
 * @interface NonceEntry
 */
interface NonceEntry {
  /** The nonce value */
  nonce: string;
  /** Timestamp when nonce was created */
  timestamp: number;
  /** User identifier */
  userId: string;
  /** Request path */
  path: string;
}

/**
 * Service for preventing replay attacks
 * @class ReplayProtectionService
 * @description Manages a short-lived token store to detect and prevent replay attacks
 * @example
 * const isValid = await replayService.validateNonce(nonce, userId, '/api/payment');
 * if (!isValid) throw new Error('Replay attack detected');
 */
@Injectable()
export class ReplayProtectionService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReplayProtectionService.name);
  private cleanupInterval: NodeJS.Timeout;
  private readonly nonceTtl: number;
  private readonly maxNonces: number;
  private readonly cleanupIntervalMs: number;

  /**
   * Creates an instance of ReplayProtectionService
   * @param {ConfigService} configService - NestJS configuration service
   * @constructor
   */
  constructor(
    private readonly configService: ConfigService,
    private readonly cacheService: AppCacheService,
  ) {
    this.nonceTtl = parseInt(this.configService.get<string>('REPLAY_NONCE_TTL', '300000'), 10);
    this.maxNonces = parseInt(this.configService.get<string>('REPLAY_MAX_NONCES', '10000'), 10);
    this.cleanupIntervalMs = parseInt(this.configService.get<string>('REPLAY_CLEANUP_INTERVAL', '600000'), 10);
  }

  /**
   * Initialize the service and start cleanup interval
   * @returns {void}
   */
  onModuleInit(): void {
    this.startCleanupInterval();
    this.logger.log('Replay protection service initialized');
  }

  /**
   * Cleanup when module is destroyed
   * @returns {void}
   */
  onModuleDestroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.logger.log('Replay protection service destroyed');
  }

  /**
   * Validates a nonce to prevent replay attacks
   * @param {string} nonce - Unique nonce to validate
   * @param {string} userId - User identifier
   * @param {string} path - API endpoint path
   * @returns {Promise<boolean>} True if nonce is valid and not replayed
   * @throws {Error} If nonce store is full
   * @example
   * const nonce = crypto.randomUUID();
   * const isValid = await validateNonce(nonce, 'user123', '/api/transfer');
   * if (!isValid) throw new ForbiddenException('Replay detected');
   */
  async validateNonce(nonce: string, userId: string, path: string): Promise<boolean> {
    const key = `${userId}:${nonce}`;

    const existing = await this.cacheService.get<NonceEntry>(key);
    if (existing) {
      this.logger.warn(`Replay attack detected: nonce ${nonce} for user ${userId} on ${path}`);
      return false;
    }

    const entry: NonceEntry = {
      nonce,
      timestamp: Date.now(),
      userId,
      path
    };

    const currentCountRaw = await this.cacheService.get<number>('replay:count');
    const currentCount = Number.isFinite(currentCountRaw as number) ? (currentCountRaw as number) : 0;
    if (this.maxNonces > 0 && currentCount >= this.maxNonces) {
      this.logger.error('Nonce store capacity exceeded');
      throw new Error('Service temporarily unavailable');
    }

    await this.cacheService.set(key, entry, Math.ceil(this.nonceTtl / 1000));
    await this.cacheService.set(
      'replay:count',
      currentCount + 1,
      Math.ceil(this.nonceTtl / 1000),
    );
    this.logger.debug(`Nonce stored: ${nonce} for user ${userId}`);

    return true;
  }

  /**
   * Generates a cryptographically secure nonce
   * @returns {string} A random UUID v4 nonce
   * @example
   * const nonce = generateNonce(); // Returns: 'f47ac10b-58cc-4372-a567-0e02b2c3d479'
   */
  generateNonce(): string {
    return randomUUID();
  }

  /**
   * Removes expired nonces from the store
   * @returns {number} Number of expired nonces removed
   * @example
   * const removed = cleanupExpiredNonces(); // Returns: 150
   */
  cleanupExpiredNonces(): number {
    // We do not keep an index of all nonce keys; reset the approximate counter periodically.
    // Individual nonce entries still expire via cache TTL and keep replay checks effective.
    void this.cacheService.set('replay:count', 0, Math.ceil(this.nonceTtl / 1000));
    return 0;
  }

  /**
   * Starts the periodic cleanup interval
   * @private
   * @returns {void}
   */
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredNonces();
    }, this.cleanupIntervalMs);
  }
}
