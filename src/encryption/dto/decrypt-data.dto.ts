import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

/**
 * DTO for decrypting data
 */
export class DecryptDataDto {
    @ApiProperty({
        description: 'Base64 encoded ciphertext',
        example: 'SGVsbG8gV29ybGQ=',
    })
    @IsString()
    @IsNotEmpty()
    ciphertext: string;

    @ApiProperty({
        description: 'Base64 encoded encrypted DEK',
        example: 'ZW5jcnlwdGVkRGVr',
    })
    @IsString()
    @IsNotEmpty()
    encryptedDek: string;

    @ApiProperty({
        description: 'Key ID used for encryption',
        example: 'local-kek-v1',
    })
    @IsString()
    @IsNotEmpty()
    keyId: string;

    @ApiProperty({
        description: 'Encryption algorithm',
        example: 'aes-256-gcm',
    })
    @IsString()
    @IsNotEmpty()
    algorithm: string;

    @ApiProperty({
        description: 'Base64 encoded initialization vector',
        example: 'cmFuZG9tSVY=',
    })
    @IsString()
    @IsNotEmpty()
    iv: string;

    @ApiProperty({
        description: 'Base64 encoded authentication tag',
        example: 'YXV0aFRhZw==',
    })
    @IsString()
    @IsNotEmpty()
    authTag: string;

    @ApiProperty({
        description: 'Optional encryption context',
        required: false,
    })
    @IsObject()
    @IsOptional()
    context?: Record<string, string>;

    @ApiProperty({
        description: 'Timestamp when data was encrypted',
        example: '2026-04-15T10:30:00.000Z',
    })
    @IsString()
    @IsNotEmpty()
    encryptedAt: string;
}
