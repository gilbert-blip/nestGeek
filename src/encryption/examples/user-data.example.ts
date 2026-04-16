/**
 * @fileoverview Example: Encrypting User PII Data
 * @module encryption/examples
 * @description Demonstrates envelope encryption for sensitive user data
 */

import { Injectable } from '@nestjs/common';
import { EncryptionService, EncryptedPayload } from '../encryption.service';

/**
 * User PII data structure
 */
interface UserPiiData {
    ssn: string;
    creditCard: string;
    bankAccount: string;
    medicalRecordNumber: string;
}

/**
 * User Data Service Example
 * @class UserDataService
 * @description Shows how to encrypt/decrypt user PII data
 */
@Injectable()
export class UserDataService {
    constructor(private readonly encryptionService: EncryptionService) { }

    /**
     * Stores encrypted user PII
     * @param {string} userId - User identifier
     * @param {UserPiiData} piiData - Sensitive user data
     * @returns {Promise<EncryptedPayload>} Encrypted payload to store in database
     * 
     * @example
     * const encrypted = await userDataService.storeUserPii('user-123', {
     *   ssn: '123-45-6789',
     *   creditCard: '4111-1111-1111-1111',
     *   bankAccount: '123456789',
     *   medicalRecordNumber: 'MRN-12345'
     * });
     * 
     * // Store in database
     * await db.userPii.create({
     *   userId: 'user-123',
     *   encryptedData: JSON.stringify(encrypted),
     *   keyId: encrypted.keyId,
     *   encryptedAt: encrypted.encryptedAt
     * });
     */
    async storeUserPii(userId: string, piiData: UserPiiData): Promise<EncryptedPayload> {
        // Convert to buffer
        const plaintext = Buffer.from(JSON.stringify(piiData), 'utf8');

        // Encrypt with context for additional security
        const encrypted = await this.encryptionService.encrypt(plaintext, {
            userId,
            dataType: 'pii',
            purpose: 'user-profile',
            environment: process.env.NODE_ENV || 'development',
        });

        return encrypted;
    }

    /**
     * Retrieves and decrypts user PII
     * @param {EncryptedPayload} encryptedPayload - Encrypted data from database
     * @returns {Promise<UserPiiData>} Decrypted user PII
     * 
     * @example
     * const dbRecord = await db.userPii.findOne({ userId: 'user-123' });
     * const encrypted = JSON.parse(dbRecord.encryptedData);
     * const piiData = await userDataService.retrieveUserPii(encrypted);
     * console.log(piiData.ssn); // 123-45-6789
     */
    async retrieveUserPii(encryptedPayload: EncryptedPayload): Promise<UserPiiData> {
        const decrypted = await this.encryptionService.decrypt(encryptedPayload);
        return JSON.parse(decrypted.plaintext.toString('utf8'));
    }

    /**
     * Re-encrypts user PII during key rotation
     * @param {string} userId - User identifier
     * @param {EncryptedPayload} oldEncrypted - Old encrypted payload
     * @returns {Promise<EncryptedPayload>} Re-encrypted payload with new key
     * 
     * @example
     * // During key rotation job
     * const users = await db.userPii.find({ keyId: 'old-key-id' });
     * for (const user of users) {
     *   const oldEncrypted = JSON.parse(user.encryptedData);
     *   const reEncrypted = await userDataService.rotateUserPiiKey(user.userId, oldEncrypted);
     *   await db.userPii.update(
     *     { userId: user.userId },
     *     { encryptedData: JSON.stringify(reEncrypted), keyId: reEncrypted.keyId }
     *   );
     * }
     */
    async rotateUserPiiKey(
        userId: string,
        oldEncrypted: EncryptedPayload,
    ): Promise<EncryptedPayload> {
        return this.encryptionService.reEncrypt(oldEncrypted, {
            userId,
            dataType: 'pii',
            purpose: 'user-profile',
            environment: process.env.NODE_ENV || 'development',
            rotatedAt: new Date().toISOString(),
        });
    }
}
