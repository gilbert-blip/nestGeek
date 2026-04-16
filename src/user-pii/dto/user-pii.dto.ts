import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, ValidateIf } from 'class-validator';

export class CreateUserPiiDto {
    @ApiProperty({ example: '123-45-6789', description: 'User Social Security Number' })
    @IsString()
    @IsNotEmpty()
    ssn: string;

    @ApiProperty({ example: '4111-1111-1111-1111', description: 'Credit Card Number' })
    @IsString()
    @IsNotEmpty()
    creditCard: string;

    @ApiProperty({ example: '123456789', description: 'Bank Account Number' })
    @IsString()
    @IsNotEmpty()
    bankAccount: string;

    @ApiProperty({ example: 'MRN-12345', description: 'Medical Record Number' })
    @IsString()
    @IsNotEmpty()
    medicalRecordNumber: string;
}

export class UserPiiResponseDto {
    @ApiProperty({ example: '123-45-6789' })
    ssn: string;

    @ApiProperty({ example: '4111-1111-1111-1111' })
    creditCard: string;

    @ApiProperty({ example: '123456789' })
    bankAccount: string;

    @ApiProperty({ example: 'MRN-12345' })
    medicalRecordNumber: string;

    @ApiProperty({ example: 'local-kek-v1', description: 'The current active encryption key id' })
    keyId: string;

    @ApiProperty()
    encryptedAt: Date;
}
