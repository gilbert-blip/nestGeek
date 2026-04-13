/**
 * @fileoverview Local Authentication Guard
 * @module auth/guards
 * @description Validates username/password credentials for login endpoints
 * @requires @nestjs/common
 * @requires @nestjs/passport
 * @see https://docs.nestjs.com/security/authentication
 */

import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Local Authentication Guard
 * @class LocalAuthGuard
 * @extends {AuthGuard('local')}
 * @description Validates email/password credentials using Passport Local strategy
 * @useGuards
 * @example
 * @Post('login')
 * @UseGuards(LocalAuthGuard)
 * async login(@Request() req) {
 *   // req.user is populated by LocalStrategy.validate()
 *   return this.authService.login(req.user);
 * }
 */
@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
