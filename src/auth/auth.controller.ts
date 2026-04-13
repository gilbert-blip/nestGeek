import { Controller, Post, Body, UseGuards, Request, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { FingerprintService } from '../security/fingerprint.service';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Public, Authenticated } from '../security/decorators/security.decorators';
import { ApiJweReadSecurity } from '../docs/swagger-security.decorators';

@ApiTags('auth')
@Controller('auth')
@Public()
export class AuthController {
  constructor(
    private authService: AuthService,
    private fingerprintService: FingerprintService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User successfully registered.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  async register(@Body() registerDto: RegisterDto) {
    const user = await this.authService.register(registerDto);
    return {
      data: {
        type: 'users',
        id: user.id,
        attributes: {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      },
    };
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  @ApiOperation({
    summary: 'Login user',
    description:
      '**Prerequisites:** A user must already exist in the database (use **POST /auth/register** first, or run `npm run prisma:seed` for demo user `john.doe@example.com` / `password123`).\n\n' +
      '**Authorize panel:** Leave **JWT-auth (Bearer)** empty — you get the JWE `access_token` *from this response*. **fingerprint** is optional.\n\n' +
      '**Request body:** JSON with `email` and `password` exactly as stored (case-sensitive email).',
  })
  @ApiResponse({ status: 200, description: 'User successfully logged in.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiHeader({
    name: 'X-Fingerprint',
    required: false,
    description: 'Stable client fingerprint string; stored in the JWE when present',
  })
  async login(@Request() req, @Body() loginDto: LoginDto) {
    const fingerprint = this.fingerprintService.resolveRequestFingerprint(req);
    return this.authService.login(req.user, fingerprint);
  }

  @Authenticated()
  @ApiJweReadSecurity()
  @Get('profile')
  @ApiOperation({ summary: 'Get user profile' })
  @ApiResponse({ status: 200, description: 'User profile retrieved successfully.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getProfile(@Request() req) {
    return {
      data: {
        type: 'users',
        id: req.user.id,
        attributes: {
          email: req.user.email,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
        },
      },
    };
  }
}
