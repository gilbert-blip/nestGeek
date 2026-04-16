import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { EncryptionService } from '../encryption/encryption.service';
import { CreateUserPiiDto, UserPiiResponseDto } from './dto/user-pii.dto';

@Injectable()
export class UserPiiService {
    constructor(
        private prisma: PrismaService,
        private encryptionService: EncryptionService,
    ) { }

    /**
     * Encrypts and securely stores or updates the user's PII representation in the database.
     */
    async storeUserPii(userId: string, piiData: CreateUserPiiDto): Promise<void> {
        // Convert to buffer required by the EncryptionService
        const plaintext = Buffer.from(JSON.stringify(piiData), 'utf8');

        // Bind encryption to the specific user's context to prevent cross-user swapping payloads
        const encrypted = await this.encryptionService.encrypt(plaintext, {
            userId,
            dataType: 'pii',
            environment: process.env.NODE_ENV || 'development',
        });

        // Insert or Update inside Prisma
        await this.prisma.userPii.upsert({
            where: { userId },
            update: {
                encryptedData: JSON.stringify(encrypted),
                keyId: encrypted.keyId,
                encryptedAt: new Date(encrypted.encryptedAt),
            },
            create: {
                userId,
                encryptedData: JSON.stringify(encrypted),
                keyId: encrypted.keyId,
                encryptedAt: new Date(encrypted.encryptedAt),
            },
        });
    }

    /**
     * Retrieves the database row, dynamically decrypts the payload, and returns the plaintext DTO
     */
    async retrieveUserPii(userId: string): Promise<UserPiiResponseDto> {
        const dbRecord = await this.prisma.userPii.findUnique({
            where: { userId }
        });

        if (!dbRecord) {
            throw new NotFoundException('User PII data not found');
        }

        const encryptedPayload = JSON.parse(dbRecord.encryptedData);
        
        // Decrypt the payload using the envelope encryption module
        const decrypted = await this.encryptionService.decrypt(encryptedPayload);

        // Parse plaintext Buffer securely back into our DTO shape
        const piiData = JSON.parse(decrypted.plaintext.toString('utf8'));

        return {
            ...piiData,
            keyId: decrypted.keyId,
            encryptedAt: dbRecord.encryptedAt,
        };
    }
}
