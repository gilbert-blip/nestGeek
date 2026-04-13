/**
 * @fileoverview JWE (JSON Web Encryption) Service for encrypting and decrypting JWTs
 * @module security/jwe
 * @description Provides enterprise-grade encryption for tokens at rest and in transit
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jose from 'jose';

/**
 * Interface for JWE token payload
 * @interface JwePayload
 */
export interface JwePayload {
  /** Subject identifier */
  sub: string;
  /** Email address */
  email: string;
  /** Trust tier level */
  tier: string;
  /** Token scopes */
  scopes: string[];
  /** Issued at timestamp */
  iat: number;
  /** Expiration timestamp */
  exp: number;
  /** Optional fingerprint hash */
  fingerprint?: string;
  /** Optional nonce for replay protection */
  nonce?: string;
}

/**
 * Service for JWE encryption operations
 * @class JweService
 * @description Handles encryption and decryption of JWTs using AES-256-GCM
 * @example
 * const encrypted = await jweService.encrypt(payload);
 * const decrypted = await jweService.decrypt(encrypted);
 */
@Injectable()
export class JweService {
  private readonly logger = new Logger(JweService.name);
  private readonly secretKey: Uint8Array;
  private readonly algorithm: string;
  private readonly keyWrapAlg: string;

  /**
   * Creates an instance of JweService
   * @param {ConfigService} configService - NestJS configuration service
   * @constructor
   */
  constructor(private readonly configService: ConfigService) {
    const secret = this.configService.get<string>('JWE_SECRET_KEY') || 'default-32-char-secret-for-jwe-encryption';
    if (!secret || secret.length < 32) {
      throw new Error('JWE_SECRET_KEY must be at least 32 characters');
    }
    this.secretKey = new TextEncoder().encode(secret);
    this.algorithm = this.configService.get<string>('JWE_ALGORITHM', 'A256GCM');
    this.keyWrapAlg = this.configService.get<string>('JWE_KEY_WRAP_ALG', 'A256KW');
  }

  /**
   * Encrypts a JWT payload into JWE format
   * @param {JwePayload} payload - The JWT payload to encrypt
   * @returns {Promise<string>} The encrypted JWE token
   * @throws {Error} If encryption fails
   * @example
   * const payload = { sub: 'user123', email: 'user@example.com', tier: 'authenticated', scopes: ['read'], iat: Date.now(), exp: Date.now() + 3600000 };
   * const jwe = await encrypt(payload);
   * // Returns: 'eyJhbGciOiJBMjU2S1d...'
   */
  async encrypt(payload: JwePayload): Promise<string> {
    try {
      const jwe = await new jose.CompactEncrypt(
        new TextEncoder().encode(JSON.stringify(payload))
      )
        .setProtectedHeader({ 
          alg: this.keyWrapAlg, 
          enc: this.algorithm,
          typ: 'JWE'
        })
        .encrypt(this.secretKey);

      this.logger.debug(`JWE encrypted for user: ${payload.sub}`);
      return jwe;
    } catch (error) {
      this.logger.error(`JWE encryption failed: ${(error as Error).message}`);
      throw new Error('Token encryption failed');
    }
  }

  /**
   * Decrypts a JWE token back to JWT payload
   * @param {string} jwe - The JWE token to decrypt
   * @returns {Promise<JwePayload>} The decrypted payload
   * @throws {Error} If decryption fails or token is invalid
   * @example
   * const decrypted = await decrypt('eyJhbGciOiJBMjU2S1d...');
   * // Returns: { sub: 'user123', email: 'user@example.com', ... }
   */
  async decrypt(jwe: string): Promise<JwePayload> {
    try {
      const { plaintext } = await jose.compactDecrypt(jwe, this.secretKey);
      const payload = JSON.parse(new TextDecoder().decode(plaintext)) as JwePayload;
      
      this.logger.debug(`JWE decrypted for user: ${payload.sub}`);
      return payload;
    } catch (error) {
      this.logger.error(`JWE decryption failed: ${(error as Error).message}`);
      throw new Error('Invalid or expired token');
    }
  }

  /**
   * Validates if a JWE token is properly formatted
   * @param {string} token - The token to validate
   * @returns {boolean} True if token appears to be valid JWE format
   * @example
   * const isValid = isValidJwe('eyJhbGciOiJBMjU2S1d...'); // true
   * const isValid = isValidJwe('invalid.token'); // false
   */
  isValidJwe(token: string): boolean {
    try {
      const parts = token.split('.');
      return parts.length === 5;
    } catch {
      return false;
    }
  }
}
