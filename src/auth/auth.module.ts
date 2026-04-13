/**
 * @fileoverview Authentication Module - NestJS Auth Feature Module
 * @module auth
 * @description Configures authentication with Passport strategies (JWT, Local) and JWT module
 * @requires @nestjs/common
 * @requires @nestjs/passport
 * @requires @nestjs/jwt
 * @requires @nestjs/config
 * @requires ./auth.service
 * @requires ./auth.controller
 * @requires ./strategies/jwt.strategy
 * @requires ./strategies/local.strategy
 * @requires ../users/users.module
 */

import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import type { StringValue } from 'ms';

/**
 * Authentication Module
 * @module AuthModule
 * @description Aggregates authentication components: services, controllers, strategies, and JWT configuration
 * @example
 * // In AppModule:
 * imports: [AuthModule]
 * 
 * // Then use guards in controllers:
 * @UseGuards(JwtAuthGuard)
 * @UseGuards(LocalAuthGuard)
 */
@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '7d') as StringValue,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [AuthService, JwtStrategy, LocalStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
