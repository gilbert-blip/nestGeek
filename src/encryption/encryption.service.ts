/**
 * @fileoverview Envelope Encryption Service - Core encryption/decryption logic
 * @module encryption
 * @description Implements envelope encryption pattern with DEK generation and KEK wrapping
 */

import { Inject, Injectable, Logger } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { IKekProvider, KEK_PROVIDER } from './interfaces/kek-provider.interface';

/**
 * Encrypted payload structure
 * @interface EncryptedPayload
 */
export interface EncryptedPayload {
    /** Encrypted data */
    ciphertext: string; // Base64 encoded
    /** Encrypted Data Encryption Key (wrapped by KEK) */
    encryptedDek: string; // Base64 encoded
    /** Key identifier used to wrap the DEK */
    keyId: string;
    /** Algorithm used for data encryption */
    algorithm: string;
    /** Initialization vector (base64) */
    iv: string;
    /** Authentication tag for GCM mode (base64) */
    authTag: string;
    /** Optional encryption context */
    context?: Record<string, string>;
    /** Timestamp of encryption */
    encryptedAt: string;
}

/**
 * Decrypted payload result
 * @interface DecryptedPayload
 */
export interface DecryptedPayload {
    /** Decrypted plaintext data */
    plaintext: Buffer;
    /** Key ID used for decryption */
    keyId: string;
    /** Timestamp when data was encrypted */
    encryptedAt: Date;
}

/**
 * Envelope Encryption Service
 * @class EncryptionService
 * @description Provides envelope encryption using DEK/KEK pattern
 * 
 * Envelope Encryption Flow:
 * 1. Generate random Data Encryption Key (DEK)
 * 2. Encrypt data with DEK using AES-256-GCM
 * 3. Encrypt DEK with Key Encryption Key (KEK)
 * 4. Store encrypted data + encrypted DEK together
 * 
 * Benefits:
 * - Efficient: Only small DEK is encrypted with KEK (not entire payload)
 * - Scalable: Can encrypt large data without KEK provider limits
 * - Flexible: Easy to rotate KEK without re-encrypting all data
 * - Secure: Each payload gets unique DEK
 * 
 * @example
 * const encrypted = await encryptionService.encrypt(
 *   Buffer.from('sensitive data'),
 *   { userId: '123', purpose: 'user-profile' }
 * );
 * 
 * const decrypted = await encryptionService.decrypt(encrypted);
 * console.log(decrypted.plaintext.toString());
 */
@Injectable()
export class EncryptionService {
    private readonly logger = new Logger(EncryptionService.name);
    private readonly algorithm = 'aes-256-gcm';
    private readonly dekLength = 32; // 256 bits
    private readonly ivLength = 12; // 96 bits for GCM
    private readonly authTagLength = 16; // 128 bits

    /**
     * Creates an instance of EncryptionService
     * @param {IKekProvider} kekProvider - Key Encryption Key provider (injected)
     * @constructor
     */
    constructor(
        @Inject(KEK_PROVIDER)
        private readonly kekProvider: IKekProvider,
    ) {
        this.logger.log('Envelope encryption service initialized');
    }

    /**
     * Encrypts data using envelope encryption
     * @param {Buffer} plaintext - Data to encrypt
     * @param {Record<string, string>} [context] - Optional encryption context for additional security
     * @returns {Promise<EncryptedPayload>} Encrypted payload with wrapped DEK
     * @throws {Error} If encryption fails or plaintext is empty
     * 
     * Process:
     * 1. Generate random DEK (256-bit)
     * 2. Generate random IV for AES-GCM
     * 3. Encrypt plaintext with DEK
     * 4. Wrap DEK with KEK provider
     * 5. Return encrypted data + encrypted DEK
     * 
     * @example
     * const userData = Buffer.from(JSON.stringify({ email: 'user@example.com', ssn: '123-45-6789' }));
     * const encrypted = await encryptionService.encrypt(userData, {
     *   userId: '12345',
     *   dataType: 'pii',
     *   environment: 'production'
     * });
     * 
     * // Store encrypted payload in database
     * await db.save({ userId: '12345', encryptedData: encrypted });
     */
    async encrypt(
        plaintext: Buffer,
        context?: Record<string, string>,
    ): Promise<EncryptedPayload> {
        try {
            // Validate input
            if (!plaintext || plaintext.length === 0) {
                throw new Error('Plaintext cannot be empty');
            }

            this.logger.debug(`Encrypting ${plaintext.length} bytes`);

            // Step 1: Generate Data Encryption Key (DEK)
            const dek = randomBytes(this.dekLength);

            // Step 2: Generate random IV for AES-GCM
            const iv = randomBytes(this.ivLength);

            // Step 3: Encrypt data with DEK
            const cipher = createCipheriv(this.algorithm, dek, iv);

            // Add additional authenticated data (AAD) if context provided
            if (context) {
                const aad = Buffer.from(JSON.stringify(context), 'utf8');
                cipher.setAAD(aad);
            }

            const encrypted = Buffer.concat([
                cipher.update(plaintext),
                cipher.final(),
            ]);

            const authTag = cipher.getAuthTag();

            // Step 4: Wrap DEK with KEK provider
            const wrappedDek = await this.kekProvider.encrypt(dek, context);

            // Step 5: Construct encrypted payload
            const payload: EncryptedPayload = {
                ciphertext: encrypted.toString('base64'),
                encryptedDek: wrappedDek.ciphertext.toString('base64'),
                keyId: wrappedDek.keyId,
                algorithm: this.algorithm,
                iv: iv.toString('base64'),
                authTag: authTag.toString('base64'),
                context,
                encryptedAt: new Date().toISOString(),
            };

            this.logger.log(`Successfully encrypted ${plaintext.length} bytes with key ${wrappedDek.keyId}`);

            // Clear sensitive data from memory
            dek.fill(0);

            return payload;
        } catch (error) {
            this.logger.error(`Encryption failed: ${(error as Error).message}`);
            throw new Error(`Envelope encryption failed: ${(error as Error).message}`);
        }
    }

    /**
     * Decrypts data using envelope encryption
     * @param {EncryptedPayload} payload - Encrypted payload with wrapped DEK
     * @returns {Promise<DecryptedPayload>} Decrypted data
     * @throws {Error} If decryption fails, key unavailable, or authentication fails
     * 
     * Process:
     * 1. Unwrap DEK using KEK provider
     * 2. Decrypt ciphertext with unwrapped DEK
     * 3. Verify authentication tag
     * 4. Return plaintext
     * 
     * @example
     * const encrypted = await db.findOne({ userId: '12345' });
     * const decrypted = await encryptionService.decrypt(encrypted.encryptedData);
     * const userData = JSON.parse(decrypted.plaintext.toString());
     * console.log(userData.email); // user@example.com
     */
    async decrypt(payload: EncryptedPayload): Promise<DecryptedPayload> {
        try {
            // Validate payload
            if (!payload.ciphertext || !payload.encryptedDek || !payload.keyId) {
                throw new Error('Invalid encrypted payload: missing required fields');
            }

            this.logger.debug(`Decrypting data encrypted with key ${payload.keyId}`);

            // Step 1: Check if key is still available
            const keyAvailable = await this.kekProvider.isKeyAvailable(payload.keyId);
            if (!keyAvailable) {
                throw new Error(`Key ${payload.keyId} is not available - may need re-encryption`);
            }

            // Step 2: Unwrap DEK using KEK provider
            const encryptedDekBuffer = Buffer.from(payload.encryptedDek, 'base64');
            const unwrappedDek = await this.kekProvider.decrypt(
                encryptedDekBuffer,
                payload.keyId,
                payload.context,
            );

            // Step 3: Decrypt data with unwrapped DEK
            const iv = Buffer.from(payload.iv, 'base64');
            const authTag = Buffer.from(payload.authTag, 'base64');
            const ciphertext = Buffer.from(payload.ciphertext, 'base64');

            const decipher = createDecipheriv(this.algorithm, unwrappedDek.plaintext, iv);
            decipher.setAuthTag(authTag);

            // Add additional authenticated data (AAD) if context provided
            if (payload.context) {
                const aad = Buffer.from(JSON.stringify(payload.context), 'utf8');
                decipher.setAAD(aad);
            }

            const plaintext = Buffer.concat([
                decipher.update(ciphertext),
                decipher.final(),
            ]);

            this.logger.log(`Successfully decrypted ${plaintext.length} bytes with key ${payload.keyId}`);

            // Clear sensitive data from memory
            unwrappedDek.plaintext.fill(0);

            return {
                plaintext,
                keyId: payload.keyId,
                encryptedAt: new Date(payload.encryptedAt),
            };
        } catch (error) {
            this.logger.error(`Decryption failed: ${(error as Error).message}`);
            throw new Error(`Envelope decryption failed: ${(error as Error).message}`);
        }
    }

    /**
     * Re-encrypts data with a new KEK (for key rotation)
     * @param {EncryptedPayload} oldPayload - Payload encrypted with old key
     * @param {Record<string, string>} [newContext] - Optional new encryption context
     * @returns {Promise<EncryptedPayload>} Payload re-encrypted with current key
     * @throws {Error} If re-encryption fails
     * 
     * Use Cases:
     * - Key rotation: Migrate data to new KEK
     * - Context update: Change encryption context
     * - Algorithm upgrade: Move to newer encryption algorithm
     * 
     * @example
     * // During key rotation
     * const oldEncrypted = await db.findOne({ userId: '12345' });
     * const reEncrypted = await encryptionService.reEncrypt(oldEncrypted);
     * await db.update({ userId: '12345', encryptedData: reEncrypted });
     */
    async reEncrypt(
        oldPayload: EncryptedPayload,
        newContext?: Record<string, string>,
    ): Promise<EncryptedPayload> {
        try {
            this.logger.log(`Re-encrypting data from key ${oldPayload.keyId}`);

            // Decrypt with old key
            const decrypted = await this.decrypt(oldPayload);

            // Encrypt with current key
            const reEncrypted = await this.encrypt(
                decrypted.plaintext,
                newContext || oldPayload.context,
            );

            // Clear sensitive data
            decrypted.plaintext.fill(0);

            this.logger.log(`Successfully re-encrypted data from key ${oldPayload.keyId} to ${reEncrypted.keyId}`);

            return reEncrypted;
        } catch (error) {
            this.logger.error(`Re-encryption failed: ${(error as Error).message}`);
            throw new Error(`Re-encryption failed: ${(error as Error).message}`);
        }
    }

    /**
     * Validates if an encrypted payload can be decrypted
     * @param {EncryptedPayload} payload - Encrypted payload to validate
     * @returns {Promise<boolean>} True if payload can be decrypted
     * 
     * @example
     * const canDecrypt = await encryptionService.canDecrypt(encrypted);
     * if (!canDecrypt) {
     *   // Trigger re-encryption workflow
     *   const reEncrypted = await encryptionService.reEncrypt(encrypted);
     * }
     */
    async canDecrypt(payload: EncryptedPayload): Promise<boolean> {
        try {
            return await this.kekProvider.isKeyAvailable(payload.keyId);
        } catch (error) {
            this.logger.error(`Validation failed: ${(error as Error).message}`);
            return false;
        }
    }

    /**
     * Gets the current KEK identifier
     * @returns {Promise<string>} Current key ID
     */
    async getCurrentKeyId(): Promise<string> {
        return this.kekProvider.getCurrentKeyId();
    }
}
