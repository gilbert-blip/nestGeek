/**
 * @fileoverview KEK Provider Interface - Strategy pattern for key encryption key management
 * @module encryption/interfaces
 * @description Defines the contract for Key Encryption Key (KEK) providers
 */

/**
 * Result of KEK encryption operation
 * @interface KekEncryptResult
 */
export interface KekEncryptResult {
    /** Encrypted data (wrapped DEK) */
    ciphertext: Buffer;
    /** Key identifier or version used for encryption */
    keyId: string;
    /** Additional metadata from the provider (e.g., AWS KMS context) */
    metadata?: Record<string, unknown>;
}

/**
 * Result of KEK decryption operation
 * @interface KekDecryptResult
 */
export interface KekDecryptResult {
    /** Decrypted data (unwrapped DEK) */
    plaintext: Buffer;
    /** Key identifier or version used for decryption */
    keyId: string;
}

/**
 * Key Encryption Key (KEK) Provider Interface
 * @interface IKekProvider
 * @description Contract for implementing different KEK providers (local, AWS KMS, etc.)
 * 
 * @example
 * // Implement a custom provider
 * class CustomKekProvider implements IKekProvider {
 *   async encrypt(plaintext: Buffer, context?: Record<string, string>): Promise<KekEncryptResult> {
 *     // Implementation
 *   }
 *   async decrypt(ciphertext: Buffer, keyId: string, context?: Record<string, string>): Promise<KekDecryptResult> {
 *     // Implementation
 *   }
 * }
 */
export interface IKekProvider {
    /**
     * Encrypts data using the Key Encryption Key
     * @param {Buffer} plaintext - Data to encrypt (typically a DEK)
     * @param {Record<string, string>} [context] - Optional encryption context for additional security
     * @returns {Promise<KekEncryptResult>} Encrypted data with key identifier
     * @throws {Error} If encryption fails
     */
    encrypt(plaintext: Buffer, context?: Record<string, string>): Promise<KekEncryptResult>;

    /**
     * Decrypts data using the Key Encryption Key
     * @param {Buffer} ciphertext - Encrypted data to decrypt
     * @param {string} keyId - Key identifier or version to use for decryption
     * @param {Record<string, string>} [context] - Optional encryption context (must match encryption context)
     * @returns {Promise<KekDecryptResult>} Decrypted data
     * @throws {Error} If decryption fails or key is unavailable
     */
    decrypt(ciphertext: Buffer, keyId: string, context?: Record<string, string>): Promise<KekDecryptResult>;

    /**
     * Gets the current key identifier
     * @returns {Promise<string>} Current key ID
     */
    getCurrentKeyId(): Promise<string>;

    /**
     * Validates if a key ID is still valid/available
     * @param {string} keyId - Key identifier to validate
     * @returns {Promise<boolean>} True if key is available
     */
    isKeyAvailable(keyId: string): Promise<boolean>;
}

/**
 * Token for dependency injection of KEK provider
 */
export const KEK_PROVIDER = Symbol('KEK_PROVIDER');
