/**
 * @fileoverview Local KEK Provider - Uses local master key for envelope encryption
 * @module encryption/providers
 * @description Implements KEK provider using Node.js crypto with local master key
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'crypto';
import { IKekProvider, KekEncryptResult, KekDecryptResult } from '../interfaces/kek-provider.interface';

/**
 * Local Key Encryption Key Provider
 * @class LocalKekProvider
 * @implements {IKekProvider}
 * @description Encrypts/decrypts DEKs using a local master key stored in environment
 * 
 * Security Notes:
 * - Master key should be stored securely (e.g., AWS Secrets Manager, HashiCorp Vault)
 * - Key should be at least 32 bytes (256 bits) for AES-256
 * - Consider using hardware security modules (HSM) in production
 * 
 * @example
 * const provider = new LocalKekProvider(configService);
 * const result = await provider.encrypt(dekBuffer);
 * const decrypted = await provider.decrypt(result.ciphertext, result.keyId);
 */
@Injectable()
export class LocalKekProvider implements IKekProvider {
    private readonly logger = new Logger(LocalKekProvider.name);
    private readonly masterKey: Buffer;
    private readonly keyId: string;
    private readonly algorithm = 'aes-256-gcm';
    private readonly ivLength = 12; // 96 bits for GCM
    private readonly authTagLength = 16; // 128 bits

    /**
     * Creates an instance of LocalKekProvider
     * @param {ConfigService} configService - NestJS configuration service
     * @constructor
     * @throws {Error} If master key is not configured or invalid
     */
    constructor(private readonly configService: ConfigService) {
        const masterKeyHex = this.configService.get<string>('ENVELOPE_MASTER_KEY');

        if (!masterKeyHex) {
            throw new Error('ENVELOPE_MASTER_KEY is not configured');
        }

        // Derive a 256-bit key from the master key using SHA-256
        this.masterKey = createHash('sha256').update(masterKeyHex).digest();

        if (this.masterKey.length !== 32) {
            throw new Error('Master key must be 32 bytes (256 bits) after hashing');
        }

        // Generate key ID from master key hash (for versioning)
        this.keyId = createHash('sha256')
            .update(this.masterKey)
            .digest('hex')
            .substring(0, 16);

        this.logger.log(`Local KEK provider initialized with key ID: ${this.keyId}`);
    }

    /**
     * Encrypts plaintext using AES-256-GCM
     * @param {Buffer} plaintext - Data to encrypt (DEK)
     * @param {Record<string, string>} [context] - Additional authenticated data (AAD)
     * @returns {Promise<KekEncryptResult>} Encrypted data with IV and auth tag
     * @throws {Error} If encryption fails
     * 
     * @example
     * const dek = randomBytes(32);
     * const result = await provider.encrypt(dek, { purpose: 'user-data' });
     */
    async encrypt(plaintext: Buffer, context?: Record<string, string>): Promise<KekEncryptResult> {
        try {
            // Generate random IV (nonce) for GCM
            const iv = randomBytes(this.ivLength);

            // Create cipher
            const cipher = createCipheriv(this.algorithm, this.masterKey, iv);

            // Add additional authenticated data (AAD) if provided
            if (context) {
                const aad = Buffer.from(JSON.stringify(context), 'utf8');
                cipher.setAAD(aad);
            }

            // Encrypt
            const encrypted = Buffer.concat([
                cipher.update(plaintext),
                cipher.final(),
            ]);

            // Get authentication tag
            const authTag = cipher.getAuthTag();

            // Combine: IV + encrypted data + auth tag
            const ciphertext = Buffer.concat([iv, encrypted, authTag]);

            this.logger.debug(`Encrypted ${plaintext.length} bytes with key ${this.keyId}`);

            return {
                ciphertext,
                keyId: this.keyId,
                metadata: {
                    algorithm: this.algorithm,
                    ivLength: this.ivLength,
                    authTagLength: this.authTagLength,
                },
            };
        } catch (error) {
            this.logger.error(`Encryption failed: ${(error as Error).message}`);
            throw new Error(`KEK encryption failed: ${(error as Error).message}`);
        }
    }

    /**
     * Decrypts ciphertext using AES-256-GCM
     * @param {Buffer} ciphertext - Encrypted data (IV + encrypted + auth tag)
     * @param {string} keyId - Key identifier (must match current key)
     * @param {Record<string, string>} [context] - Additional authenticated data (must match encryption)
     * @returns {Promise<KekDecryptResult>} Decrypted plaintext
     * @throws {Error} If decryption fails, key mismatch, or authentication fails
     * 
     * @example
     * const decrypted = await provider.decrypt(encryptedDek, keyId, { purpose: 'user-data' });
     */
    async decrypt(
        ciphertext: Buffer,
        keyId: string,
        context?: Record<string, string>,
    ): Promise<KekDecryptResult> {
        try {
            // Validate key ID
            if (keyId !== this.keyId) {
                throw new Error(`Key ID mismatch: expected ${this.keyId}, got ${keyId}`);
            }

            // Validate minimum length
            const minLength = this.ivLength + this.authTagLength;
            if (ciphertext.length < minLength) {
                throw new Error(`Invalid ciphertext length: ${ciphertext.length} < ${minLength}`);
            }

            // Extract components
            const iv = ciphertext.subarray(0, this.ivLength);
            const authTag = ciphertext.subarray(ciphertext.length - this.authTagLength);
            const encrypted = ciphertext.subarray(this.ivLength, ciphertext.length - this.authTagLength);

            // Create decipher
            const decipher = createDecipheriv(this.algorithm, this.masterKey, iv);
            decipher.setAuthTag(authTag);

            // Add additional authenticated data (AAD) if provided
            if (context) {
                const aad = Buffer.from(JSON.stringify(context), 'utf8');
                decipher.setAAD(aad);
            }

            // Decrypt
            const plaintext = Buffer.concat([
                decipher.update(encrypted),
                decipher.final(),
            ]);

            this.logger.debug(`Decrypted ${plaintext.length} bytes with key ${keyId}`);

            return {
                plaintext,
                keyId,
            };
        } catch (error) {
            this.logger.error(`Decryption failed: ${(error as Error).message}`);
            throw new Error(`KEK decryption failed: ${(error as Error).message}`);
        }
    }

    /**
     * Gets the current key identifier
     * @returns {Promise<string>} Current key ID
     */
    async getCurrentKeyId(): Promise<string> {
        return this.keyId;
    }

    /**
     * Validates if a key ID is available
     * @param {string} keyId - Key identifier to validate
     * @returns {Promise<boolean>} True if key matches current key
     */
    async isKeyAvailable(keyId: string): Promise<boolean> {
        return keyId === this.keyId;
    }
}
