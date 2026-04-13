/**
 * @fileoverview Device/Client Fingerprinting Service
 * @module security/fingerprint
 * @description Generates unique fingerprints for devices to detect anomalies and prevent session hijacking
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { Request } from 'express';

/**
 * Interface for fingerprint components
 * @interface FingerprintComponents
 */
export interface FingerprintComponents {
  /** User agent string */
  userAgent: string;
  /** IP address */
  ip: string;
  /** Accept language header */
  language: string;
  /** Screen resolution (if available) */
  screenResolution?: string;
  /** Timezone */
  timezone: string;
  /** Accepted encoding */
  encoding: string;
  /** Platform information */
  platform?: string;
}

/**
 * Interface for generated fingerprint result
 * @interface FingerprintResult
 */
export interface FingerprintResult {
  /** Unique fingerprint hash */
  hash: string;
  /** Confidence score (0-1) */
  confidence: number;
  /** Component values used */
  components: FingerprintComponents;
  /** Timestamp of generation */
  timestamp: number;
}

/**
 * Service for device/client fingerprinting
 * @class FingerprintService
 * @description Generates and validates device fingerprints for security
 * @example
 * const fingerprint = fingerprintService.generate(req);
 * const isValid = fingerprintService.validate(storedHash, fingerprint.hash);
 */
@Injectable()
export class FingerprintService {
  private readonly logger = new Logger(FingerprintService.name);
  private readonly salt: string;
  private readonly enabled: boolean;

  /**
   * Creates an instance of FingerprintService
   * @param {ConfigService} configService - NestJS configuration service
   * @constructor
   */
  constructor(private readonly configService: ConfigService) {
    this.salt = this.configService.get<string>('FINGERPRINT_SALT', 'default-salt-value-here');
    this.enabled = this.configService.get<boolean>('FINGERPRINT_ENABLED', true);
  }

  /**
   * Generates a fingerprint from HTTP request
   * @param {Request} req - Express request object
   * @returns {FingerprintResult} Generated fingerprint with hash and metadata
   * @example
   * const fp = generate(req);
   * // Returns: { hash: 'a1b2c3...', confidence: 0.95, components: {...}, timestamp: 1234567890 }
   */
  generate(req: Request): FingerprintResult {
    if (!this.enabled) {
      return {
        hash: 'disabled',
        confidence: 0,
        components: {} as FingerprintComponents,
        timestamp: Date.now()
      };
    }

    const components: FingerprintComponents = {
      userAgent: (req.headers['user-agent'] as string) || 'unknown',
      ip: this.getClientIp(req),
      language: (req.headers['accept-language'] as string) || 'unknown',
      timezone: (req.headers['x-timezone'] as string) || 'unknown',
      encoding: (req.headers['accept-encoding'] as string) || 'unknown',
      platform: (req.headers['sec-ch-ua-platform'] as string) || 'unknown',
      screenResolution: req.headers['x-screen-resolution'] as string
    };

    const confidence = this.calculateConfidence(components);
    const hash = this.createHash(components);
    
    const result: FingerprintResult = {
      hash,
      confidence,
      components,
      timestamp: Date.now()
    };

    this.logger.debug(`Fingerprint generated: ${hash.substring(0, 16)}...`);
    return result;
  }

  /**
   * Validates if current fingerprint matches stored one
   * @param {string} storedHash - Previously stored fingerprint hash
   * @param {string} currentHash - Current fingerprint hash
   * @returns {boolean} True if fingerprints match
   * @example
   * const isMatch = validate('a1b2c3...', 'a1b2c3...'); // true
   * const isMatch = validate('a1b2c3...', 'd4e5f6...'); // false
   */
  validate(storedHash: string, currentHash: string): boolean {
    if (!this.enabled || storedHash === 'disabled') {
      return true;
    }

    return storedHash === currentHash;
  }

  resolveRequestFingerprint(req: Request): string {
    const provided = req.headers['x-fingerprint'];
    if (typeof provided === 'string' && provided.trim().length > 0) {
      return provided;
    }

    return this.generate(req).hash;
  }

  /**
   * Creates SHA-256 hash from fingerprint components
   * @private
   * @param {FingerprintComponents} components - Fingerprint components
   * @returns {string} SHA-256 hash
   */
  private createHash(components: FingerprintComponents): string {
    const data = JSON.stringify(components) + this.salt;
    return createHash('sha256').update(data).digest('hex');
  }

  /**
   * Calculates confidence score based on component uniqueness
   * @private
   * @param {FingerprintComponents} components - Fingerprint components
   * @returns {number} Confidence score (0-1)
   */
  private calculateConfidence(components: FingerprintComponents): number {
    let score = 0;
    let total = 0;

    if (components.userAgent && components.userAgent !== 'unknown') {
      score += 0.3;
      total += 0.3;
    }
    if (components.ip && components.ip !== 'unknown') {
      score += 0.3;
      total += 0.3;
    }
    if (components.language && components.language !== 'unknown') {
      score += 0.15;
      total += 0.15;
    }
    if (components.timezone && components.timezone !== 'unknown') {
      score += 0.1;
      total += 0.1;
    }
    if (components.platform && components.platform !== 'unknown') {
      score += 0.15;
      total += 0.15;
    }

    return total > 0 ? score / total : 0;
  }

  /**
   * Extracts client IP from request
   * @private
   * @param {Request} req - Express request object
   * @returns {string} Client IP address
   */
  private getClientIp(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'] as string | string[] | undefined;
    const realIp = req.headers['x-real-ip'] as string | string[] | undefined;
    
    if (forwarded) {
      const ip = Array.isArray(forwarded) ? forwarded[0] : forwarded;
      return ip.split(',')[0].trim();
    }
    
    if (realIp) {
      return Array.isArray(realIp) ? realIp[0] : realIp;
    }
    
    return req.ip || req.socket.remoteAddress || 'unknown';
  }
}
