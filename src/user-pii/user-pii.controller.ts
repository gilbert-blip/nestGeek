import { Controller, Get, Post, Body, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { Request } from 'express';
import { UserPiiService } from './user-pii.service';
import { CreateUserPiiDto, UserPiiResponseDto } from './dto/user-pii.dto';
import { RequireTrustTier, TrustTier } from '../security/decorators/security.decorators';
import { SecurityContext } from '../security/guards/tiered-security.guard';

@ApiTags('User Personal Data (Envelope Encryption Demo)')
@Controller('user-pii')
@ApiBearerAuth('JWT-auth')
@RequireTrustTier(TrustTier.AUTHENTICATED)
export class UserPiiController {
    constructor(private readonly userPiiService: UserPiiService) {}

    @Post()
    @HttpCode(HttpStatus.OK)
    @ApiSecurity('requestNonce')
    @ApiSecurity('requestTimestamp')
    @ApiOperation({
        summary: 'Store or Update Encrypted User PII',
        description: 'Securely encrypts the inbound PII using the EncryptionService and persists the ciphertext directly to the MySQL database.'
    })
    @ApiResponse({ status: 200, description: 'PII encrypted and stored successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid payload or anti-replay check failed.' })
    async storePii(
        @Req() req: Request & { user: SecurityContext },
        @Body() dto: CreateUserPiiDto
    ) {
        const userId = req.user.userId;
        await this.userPiiService.storeUserPii(userId, dto);
        return { message: 'Data perfectly encrypted and saved to rigid database structure!' };
    }

    @Get()
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Retrieve and Decrypt User PII',
        description: 'Queries the MySQL database for the users ciphertext row, securely decrypts it, and returns the plaintext.'
    })
    @ApiResponse({ status: 200, description: 'Return the plaintext version of the users PII.', type: UserPiiResponseDto })
    @ApiResponse({ status: 404, description: 'User has no PII stored.' })
    async getPii(
        @Req() req: Request & { user: SecurityContext }
    ): Promise<UserPiiResponseDto> {
        const userId = req.user.userId;
        return this.userPiiService.retrieveUserPii(userId);
    }
}
