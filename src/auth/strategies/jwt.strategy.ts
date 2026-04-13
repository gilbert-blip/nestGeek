/**
 * @fileoverview JWT Passport Strategy
 * @module auth/strategies
 * @description Implements JWT token validation strategy for Passport authentication
 * @requires @nestjs/passport
 * @requires passport-jwt
 * @requires @nestjs/config
 * @see https://docs.nestjs.com/security/authentication
 */

import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * JWT Token Payload Interface
 * @interface JwtPayload
 */
interface JwtPayload {
  /** Subject - user ID */
  sub: string;
  /** User email */
  email: string;
  /** First name */
  firstName: string;
  /** Last name */
  lastName: string;
}

/**
 * JWT Passport Strategy
 * @class JwtStrategy
 * @extends {PassportStrategy(Strategy)}
 * @description Validates JWT tokens from Authorization header and extracts user information
 * @example
 * // Strategy automatically invoked by JwtAuthGuard:
 * @Get('protected')
 * @UseGuards(JwtAuthGuard)
 * async protectedRoute(@Req() req) {
 *   // req.user = { id: '123', email: 'user@example.com', ... } from validate()
 * }
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  /**
   * Creates an instance of JwtStrategy
   * @constructor
   * @param {ConfigService} configService - Configuration service for JWT secret
   * @description Configures JWT validation with Bearer token extraction
   */
  constructor(private configService: ConfigService) {
    super({
      /** Extract JWT from Authorization: Bearer <token> header */
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      /** Reject expired tokens */
      ignoreExpiration: false,
      /** Secret key for token verification from environment */
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  /**
   * Validate JWT payload and return user info
   * @method validate
   * @async
   * @param {JwtPayload} payload - Decoded JWT payload
   * @returns {Promise<{id: string, email: string, firstName: string, lastName: string}>} User info attached to request
   * @description Called by Passport after token verification - returns user to be attached to req.user
   * @example
   * // Input payload: { sub: '123', email: 'user@example.com', firstName: 'John', lastName: 'Doe' }
   * // Returns: { id: '123', email: 'user@example.com', firstName: 'John', lastName: 'Doe' }
   */
  async validate(payload: JwtPayload): Promise<{ id: string; email: string; firstName: string; lastName: string }> {
    return { 
      id: payload.sub, 
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
    };
  }
}
