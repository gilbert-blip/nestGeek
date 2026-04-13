/**
 * @fileoverview Replay Attack Prevention Service using nonce/timestamp validation
 * @module security/replay
 * @description Prevents replay attacks by tracking nonces with TTL-based expiration
 */

import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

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
  private nonceStore: Map<string, NonceEntry> = new Map();
  private cleanupInterval: NodeJS.Timeout;
  private readonly nonceTtl: number;
  private readonly maxNonces: number;
  private readonly cleanupIntervalMs: number;

  /**
   * Creates an instance of ReplayProtectionService
   * @param {ConfigService} configService - NestJS configuration service
   * @constructor
   */
  constructor(private readonly configService: ConfigService) {
    this.nonceTtl = this.configService.get<number>('REPLAY_NONCE_TTL', 300000);
    this.maxNonces = this.configService.get<number>('REPLAY_MAX_NONCES', 10000);
    this.cleanupIntervalMs = this.configService.get<number>('REPLAY_CLEANUP_INTERVAL', 600000);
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
    
    if (this.nonceStore.has(key)) {
      this.logger.warn(`Replay attack detected: nonce ${nonce} for user ${userId} on ${path}`);
      return false;
    }

    if (this.nonceStore.size >= this.maxNonces) {
      this.logger.error('Nonce store capacity exceeded');
      throw new Error('Service temporarily unavailable');
    }

    const entry: NonceEntry = {
      nonce,
      timestamp: Date.now(),
      userId,
      path
    };

    this.nonceStore.set(key, entry);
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
    return crypto.randomUUID();
  }

  /**
   * Removes expired nonces from the store
   * @returns {number} Number of expired nonces removed
   * @example
   * const removed = cleanupExpiredNonces(); // Returns: 150
   */
  cleanupExpiredNonces(): number {
    const now = Date.now();
    let removed = 0;
    
    for (const [key, entry] of this.nonceStore.entries()) {
      if (now - entry.timestamp > this.nonceTtl) {
        this.nonceStore.delete(key);
        removed++;
      }
    }
    
    if (removed > 0) {
      this.logger.debug(`Cleaned up ${removed} expired nonces`);
    }
    
    return removed;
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
