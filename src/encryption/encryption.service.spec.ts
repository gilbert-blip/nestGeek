/**
 * @fileoverview Unit tests for Envelope Encryption Service
 * @module encryption/tests
 */

import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { EncryptionService } from './encryption.service';
import { LocalKekProvider } from './providers/local-kek.provider';
import { KEK_PROVIDER } from './interfaces/kek-provider.interface';

describe('EncryptionService', () => {
    let service: EncryptionService;
    let kekProvider: LocalKekProvider;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            imports: [
                ConfigModule.forRoot({
                    isGlobal: true,
                    ignoreEnvFile: true,
                    load: [
                        () => ({
                            ENVELOPE_MASTER_KEY: 'test-master-key-for-envelope-encryption-min-32-chars',
                        }),
                    ],
                }),
            ],
            providers: [
                {
                    provide: KEK_PROVIDER,
                    useClass: LocalKekProvider,
                },
                EncryptionService,
            ],
        }).compile();

        service = module.get<EncryptionService>(EncryptionService);
        kekProvider = module.get<LocalKekProvider>(KEK_PROVIDER);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('encrypt', () => {
        it('should encrypt plaintext successfully', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const encrypted = await service.encrypt(plaintext);

            expect(encrypted).toBeDefined();
            expect(encrypted.ciphertext).toBeDefined();
            expect(encrypted.encryptedDek).toBeDefined();
            expect(encrypted.keyId).toBeDefined();
            expect(encrypted.algorithm).toBe('aes-256-gcm');
            expect(encrypted.iv).toBeDefined();
            expect(encrypted.authTag).toBeDefined();
        });

        it('should encrypt with encryption context', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const context = { userId: '123', dataType: 'pii' };
            const encrypted = await service.encrypt(plaintext, context);

            expect(encrypted.context).toEqual(context);
        });

        it('should throw error for empty plaintext', async () => {
            const plaintext = Buffer.from('', 'utf8');
            await expect(service.encrypt(plaintext)).rejects.toThrow('Plaintext cannot be empty');
        });

        it('should generate unique DEK for each encryption', async () => {
            const plaintext = Buffer.from('same data', 'utf8');
            const encrypted1 = await service.encrypt(plaintext);
            const encrypted2 = await service.encrypt(plaintext);

            // Different DEKs should produce different ciphertexts
            expect(encrypted1.encryptedDek).not.toBe(encrypted2.encryptedDek);
            expect(encrypted1.ciphertext).not.toBe(encrypted2.ciphertext);
        });
    });

    describe('decrypt', () => {
        it('should decrypt encrypted data successfully', async () => {
            const originalText = 'sensitive data';
            const plaintext = Buffer.from(originalText, 'utf8');
            const encrypted = await service.encrypt(plaintext);

            const decrypted = await service.decrypt(encrypted);

            expect(decrypted.plaintext.toString('utf8')).toBe(originalText);
            expect(decrypted.keyId).toBe(encrypted.keyId);
        });

        it('should decrypt with encryption context', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const context = { userId: '123', dataType: 'pii' };
            const encrypted = await service.encrypt(plaintext, context);

            const decrypted = await service.decrypt(encrypted);

            expect(decrypted.plaintext.toString('utf8')).toBe('sensitive data');
        });

        it('should throw error for invalid payload', async () => {
            const invalidPayload: any = {
                ciphertext: '',
                encryptedDek: '',
                keyId: '',
            };

            await expect(service.decrypt(invalidPayload)).rejects.toThrow('Invalid encrypted payload');
        });

        it('should throw error for tampered ciphertext', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const encrypted = await service.encrypt(plaintext);

            // Tamper with ciphertext
            const tamperedCiphertext = Buffer.from(encrypted.ciphertext, 'base64');
            tamperedCiphertext[0] = tamperedCiphertext[0] ^ 0xFF;
            encrypted.ciphertext = tamperedCiphertext.toString('base64');

            await expect(service.decrypt(encrypted)).rejects.toThrow();
        });

        it('should throw error for wrong encryption context', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const encrypted = await service.encrypt(plaintext, { userId: '123' });

            // Change context
            encrypted.context = { userId: '456' };

            await expect(service.decrypt(encrypted)).rejects.toThrow();
        });
    });

    describe('reEncrypt', () => {
        it('should re-encrypt data successfully', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const encrypted = await service.encrypt(plaintext);

            const reEncrypted = await service.reEncrypt(encrypted);

            expect(reEncrypted.keyId).toBe(encrypted.keyId); // Same key in this test
            expect(reEncrypted.encryptedDek).not.toBe(encrypted.encryptedDek); // Different DEK
            expect(reEncrypted.ciphertext).not.toBe(encrypted.ciphertext); // Different ciphertext

            // Verify decryption works
            const decrypted = await service.decrypt(reEncrypted);
            expect(decrypted.plaintext.toString('utf8')).toBe('sensitive data');
        });

        it('should re-encrypt with new context', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const encrypted = await service.encrypt(plaintext, { version: '1' });

            const reEncrypted = await service.reEncrypt(encrypted, { version: '2' });

            expect(reEncrypted.context).toEqual({ version: '2' });
        });
    });

    describe('canDecrypt', () => {
        it('should return true for valid encrypted payload', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const encrypted = await service.encrypt(plaintext);

            const canDecrypt = await service.canDecrypt(encrypted);

            expect(canDecrypt).toBe(true);
        });

        it('should return false for invalid key ID', async () => {
            const plaintext = Buffer.from('sensitive data', 'utf8');
            const encrypted = await service.encrypt(plaintext);
            encrypted.keyId = 'invalid-key-id';

            const canDecrypt = await service.canDecrypt(encrypted);

            expect(canDecrypt).toBe(false);
        });
    });

    describe('getCurrentKeyId', () => {
        it('should return current key ID', async () => {
            const keyId = await service.getCurrentKeyId();

            expect(keyId).toBeDefined();
            expect(typeof keyId).toBe('string');
            expect(keyId.length).toBeGreaterThan(0);
        });
    });

    describe('large data encryption', () => {
        it('should handle large payloads', async () => {
            // 1MB of data
            const largeData = Buffer.alloc(1024 * 1024, 'a');
            const encrypted = await service.encrypt(largeData);

            const decrypted = await service.decrypt(encrypted);

            expect(decrypted.plaintext.length).toBe(largeData.length);
            expect(decrypted.plaintext.equals(largeData)).toBe(true);
        });
    });

    describe('concurrent operations', () => {
        it('should handle concurrent encryptions', async () => {
            const operations = Array.from({ length: 10 }, (_, i) =>
                service.encrypt(Buffer.from(`data-${i}`, 'utf8')),
            );

            const results = await Promise.all(operations);

            expect(results).toHaveLength(10);
            results.forEach((result, i) => {
                expect(result.ciphertext).toBeDefined();
            });
        });

        it('should handle concurrent decryptions', async () => {
            const encrypted = await Promise.all(
                Array.from({ length: 10 }, (_, i) =>
                    service.encrypt(Buffer.from(`data-${i}`, 'utf8')),
                ),
            );

            const decrypted = await Promise.all(
                encrypted.map((enc) => service.decrypt(enc)),
            );

            expect(decrypted).toHaveLength(10);
            decrypted.forEach((dec, i) => {
                expect(dec.plaintext.toString('utf8')).toBe(`data-${i}`);
            });
        });
    });
});
