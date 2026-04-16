import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

/**
 * DTO for encrypting data
 */
export class EncryptDataDto {
    @ApiProperty({
        description: 'Data to encrypt (will be converted to Buffer)',
        example: 'Sensitive user data: SSN 123-45-6789',
    })
    @IsString()
    @IsNotEmpty()
    data: string;

    @ApiProperty({
        description: 'Optional encryption context for additional authenticated data',
        example: { userId: '12345', dataType: 'pii', environment: 'production' },
        required: false,
    })
    @IsObject()
    @IsOptional()
    context?: Record<string, string>;
}
