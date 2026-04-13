/**
 * @fileoverview Local Passport Strategy
 * @module auth/strategies
 * @description Implements local username/password authentication strategy for Passport
 * @requires @nestjs/passport
 * @requires passport-local
 * @requires @nestjs/common
 * @requires ../auth.service
 * @see https://docs.nestjs.com/security/authentication
 */

import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';

/**
 * Local Passport Strategy
 * @class LocalStrategy
 * @extends {PassportStrategy(Strategy)}
 * @description Validates username/password credentials using email as username field
 * @example
 * // Strategy automatically invoked by LocalAuthGuard on login:
 * @Post('login')
 * @UseGuards(LocalAuthGuard)
 * async login(@Request() req) {
 *   // req.user = validated user from this.validate()
 *   return this.authService.login(req.user);
 * }
 */
@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  /**
   * Creates an instance of LocalStrategy
   * @constructor
   * @param {AuthService} authService - Authentication service for credential validation
   * @description Configures Passport Local strategy with email as username field
   */
  constructor(private authService: AuthService) {
    super({
      /** Use 'email' field instead of default 'username' */
      usernameField: 'email',
    });
  }

  /**
   * Validate user credentials
   * @method validate
   * @async
   * @param {string} email - User email address (from request body)
   * @param {string} password - User password (from request body)
   * @returns {Promise<any>} Validated user object without password
   * @throws {UnauthorizedException} If credentials are invalid
   * @description Validates credentials against database using AuthService
   * @example
   * // Input: email='user@example.com', password='secret123'
   * // Returns: { id: '123', email: 'user@example.com', ... }
   * // Throws: UnauthorizedException if invalid
   */
  async validate(email: string, password: string): Promise<any> {
    const user = await this.authService.validateUser(email, password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return user;
  }
}
