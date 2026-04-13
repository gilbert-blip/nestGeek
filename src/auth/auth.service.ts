/**
 * @fileoverview Authentication Service — registration, login, JWE access tokens (jose)
 */

import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { JweService } from '../security/jwe.service';
import { TrustTier } from '../security/guards/tiered-security.guard';
import * as bcrypt from 'bcrypt';
import ms from 'ms';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jweService: JweService,
    private configService: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);

    if (user && (await bcrypt.compare(password, user.password))) {
      const { password: _, ...result } = user;
      return result;
    }

    throw new UnauthorizedException('Invalid credentials');
  }

  async login(
    user: any,
    clientFingerprint?: string,
  ): Promise<{ access_token: string; user: any }> {
    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '7d');
    const ttlMs = ms(expiresIn as ms.StringValue);
    const nowSec = Math.floor(Date.now() / 1000);
    const exp = nowSec + Math.floor(ttlMs / 1000);

    const fp = clientFingerprint?.trim() || undefined;

    const access_token = await this.jweService.encrypt({
      sub: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      tier: TrustTier.AUTHENTICATED,
      roles: ['user'],
      scopes: ['read:articles', 'write:articles', 'read:profile'],
      iat: nowSec,
      exp,
      fingerprint: fp,
    });

    return {
      access_token,
      user: {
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

  async register(createUserDto: any): Promise<any> {
    const existingUser = await this.usersService.findByEmail(createUserDto.email);

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    return this.usersService.create(createUserDto);
  }
}
