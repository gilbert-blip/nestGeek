/**
 * @fileoverview Envelope Encryption Controller - Swagger testing endpoints
 * @module encryption
 * @description Provides REST API endpoints for testing envelope encryption
 */

import { Body, Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { EncryptionService, EncryptedPayload } from './encryption.service';
import { EncryptDataDto } from './dto/encrypt-data.dto';
import { DecryptDataDto } from './dto/decrypt-data.dto';
import { RequireTrustTier, TrustTier } from '../security/decorators/security.decorators';

/**
 * Encryption Controller
 * @class EncryptionController
 * @description REST API for envelope encryption operations
 */
@ApiTags('Envelope Encryption')
@Controller('encryption')
@ApiBearerAuth('JWT-auth')
@ApiSecurity('requestNonce')
@ApiSecurity('requestTimestamp')
export class EncryptionController {
    constructor(private readonly encryptionService: EncryptionService) { }

    /**
     * Encrypt data using envelope encryption
     * @route POST /encryption/encrypt
     */
    @Post('encrypt')
    @HttpCode(HttpStatus.OK)
    @RequireTrustTier(TrustTier.AUTHENTICATED)
    @ApiOperation({
        summary: 'Encrypt data using envelope encryption',
        description: `
      Encrypts data using the envelope encryption pattern:
      1. Generates a random Data Encryption Key (DEK)
      2. Encrypts your data with the DEK using AES-256-GCM
      3. Wraps the DEK with the Key Encryption Key (KEK)
      4. Returns encrypted data + encrypted DEK
      
      The encrypted payload can be stored in your database and decrypted later.
    `,
    })
    @ApiResponse({
        status: 200,
        description: 'Data encrypted successfully',
        schema: {
            example: {
                ciphertext: 'SGVsbG8gV29ybGQ=',
                encryptedDek: 'ZW5jcnlwdGVkRGVr',
                keyId: 'local-kek-v1',
                algorithm: 'aes-256-gcm',
                iv: 'cmFuZG9tSVY=',
                authTag: 'YXV0aFRhZw==',
                context: { userId: '12345', dataType: 'pii' },
                encryptedAt: '2026-04-15T10:30:00.000Z',
            },
        },
    })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    @ApiResponse({ status: 401, description: 'Unauthorized - Bearer token required' })
    @ApiResponse({ status: 500, description: 'Encryption failed' })
    async encrypt(@Body() dto: EncryptDataDto): Promise<EncryptedPayload> {
        const plaintext = Buffer.from(dto.data, 'utf8');
        return this.encryptionService.encrypt(plaintext, dto.context);
    }

    /**
     * Decrypt data using envelope encryption
     * @route POST /encryption/decrypt
     */
    @Post('decrypt')
    @HttpCode(HttpStatus.OK)
    @RequireTrustTier(TrustTier.AUTHENTICATED)
    @ApiOperation({
        summary: 'Decrypt data using envelope encryption',
        description: `
      Decrypts data that was encrypted using envelope encryption:
      1. Unwraps the DEK using the KEK
      2. Decrypts the ciphertext with the unwrapped DEK
      3. Verifies the authentication tag
      4. Returns the original plaintext
      
      Provide the complete encrypted payload returned from the encrypt endpoint.
    `,
    })
    @ApiResponse({
        status: 200,
        description: 'Data decrypted successfully',
        schema: {
            example: {
                plaintext: 'Sensitive user data: SSN 123-45-6789',
                keyId: 'local-kek-v1',
                encryptedAt: '2026-04-15T10:30:00.000Z',
            },
        },
    })
    @ApiResponse({ status: 400, description: 'Invalid encrypted payload' })
    @ApiResponse({ status: 401, description: 'Unauthorized - Bearer token required' })
    @ApiResponse({ status: 403, description: 'Key not available - may need re-encryption' })
    @ApiResponse({ status: 500, description: 'Decryption failed' })
    async decrypt(@Body() dto: DecryptDataDto) {
        const payload: EncryptedPayload = {
            ciphertext: dto.ciphertext,
            encryptedDek: dto.encryptedDek,
            keyId: dto.keyId,
            algorithm: dto.algorithm,
            iv: dto.iv,
            authTag: dto.authTag,
            context: dto.context,
            encryptedAt: dto.encryptedAt,
        };

        const decrypted = await this.encryptionService.decrypt(payload);

        return {
            plaintext: decrypted.plaintext.toString('utf8'),
            keyId: decrypted.keyId,
            encryptedAt: decrypted.encryptedAt,
        };
    }

    /**
     * Re-encrypt data with current key (key rotation)
     * @route POST /encryption/re-encrypt
     */
    @Post('re-encrypt')
    @HttpCode(HttpStatus.OK)
    @RequireTrustTier(TrustTier.AUTHENTICATED)
    @ApiOperation({
        summary: 'Re-encrypt data with current key',
        description: `
      Re-encrypts data for key rotation:
      1. Decrypts data with the old key
      2. Encrypts data with the current key
      3. Returns new encrypted payload
      
      Use this endpoint when rotating encryption keys.
    `,
    })
    @ApiResponse({
        status: 200,
        description: 'Data re-encrypted successfully',
        schema: {
            example: {
                ciphertext: 'bmV3Q2lwaGVydGV4dA==',
                encryptedDek: 'bmV3RW5jcnlwdGVkRGVr',
                keyId: 'local-kek-v2',
                algorithm: 'aes-256-gcm',
                iv: 'bmV3SXY=',
                authTag: 'bmV3QXV0aFRhZw==',
                encryptedAt: '2026-04-15T11:00:00.000Z',
            },
        },
    })
    @ApiResponse({ status: 400, description: 'Invalid encrypted payload' })
    @ApiResponse({ status: 401, description: 'Unauthorized - Bearer token required' })
    @ApiResponse({ status: 500, description: 'Re-encryption failed' })
    async reEncrypt(@Body() dto: DecryptDataDto): Promise<EncryptedPayload> {
        const payload: EncryptedPayload = {
            ciphertext: dto.ciphertext,
            encryptedDek: dto.encryptedDek,
            keyId: dto.keyId,
            algorithm: dto.algorithm,
            iv: dto.iv,
            authTag: dto.authTag,
            context: dto.context,
            encryptedAt: dto.encryptedAt,
        };

        return this.encryptionService.reEncrypt(payload);
    }

    /**
     * Check if encrypted data can be decrypted
     * @route POST /encryption/validate
     */
    @Post('validate')
    @HttpCode(HttpStatus.OK)
    @RequireTrustTier(TrustTier.AUTHENTICATED)
    @ApiOperation({
        summary: 'Validate if encrypted data can be decrypted',
        description: `
      Checks if the encryption key is still available for decryption.
      Returns true if the data can be decrypted, false otherwise.
      
      Use this before attempting decryption to avoid errors.
    `,
    })
    @ApiResponse({
        status: 200,
        description: 'Validation result',
        schema: {
            example: {
                canDecrypt: true,
                keyId: 'local-kek-v1',
                message: 'Key is available for decryption',
            },
        },
    })
    @ApiResponse({ status: 401, description: 'Unauthorized - Bearer token required' })
    async validate(@Body() dto: DecryptDataDto) {
        const payload: EncryptedPayload = {
            ciphertext: dto.ciphertext,
            encryptedDek: dto.encryptedDek,
            keyId: dto.keyId,
            algorithm: dto.algorithm,
            iv: dto.iv,
            authTag: dto.authTag,
            context: dto.context,
            encryptedAt: dto.encryptedAt,
        };

        const canDecrypt = await this.encryptionService.canDecrypt(payload);

        return {
            canDecrypt,
            keyId: payload.keyId,
            message: canDecrypt
                ? 'Key is available for decryption'
                : 'Key not available - re-encryption required',
        };
    }

    /**
     * Get current encryption key ID
     * @route POST /encryption/key-info
     */
    @Post('key-info')
    @HttpCode(HttpStatus.OK)
    @RequireTrustTier(TrustTier.AUTHENTICATED)
    @ApiOperation({
        summary: 'Get current encryption key information',
        description: 'Returns the current Key Encryption Key (KEK) identifier being used for new encryptions.',
    })
    @ApiResponse({
        status: 200,
        description: 'Current key information',
        schema: {
            example: {
                currentKeyId: 'local-kek-v1',
                provider: 'local',
                message: 'All new encryptions will use this key',
            },
        },
    })
    @ApiResponse({ status: 401, description: 'Unauthorized - Bearer token required' })
    async getKeyInfo() {
        const currentKeyId = await this.encryptionService.getCurrentKeyId();

        return {
            currentKeyId,
            provider: 'local', // or read from config
            message: 'All new encryptions will use this key',
        };
    }
}
