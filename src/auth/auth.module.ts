/**
 * @fileoverview Authentication Module — Local + JWE (no Passport JWT)
 */

import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule } from '@nestjs/config';
import { LocalStrategy } from './strategies/local.strategy';
import { SecurityModule } from '../security/security.module';

@Module({
  imports: [UsersModule, PassportModule, ConfigModule, SecurityModule],
  providers: [AuthService, LocalStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
