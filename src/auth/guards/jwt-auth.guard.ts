/**
 * @fileoverview JWT Authentication Guard
 * @module auth/guards
 * @description Protects routes requiring valid JWT token authentication
 * @requires @nestjs/common
 * @requires @nestjs/passport
 * @see https://docs.nestjs.com/security/authentication
 */

import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JWT Authentication Guard
 * @class JwtAuthGuard
 * @extends {AuthGuard('jwt')}
 * @description Validates JWT tokens on protected endpoints using Passport JWT strategy
 * @useGuards
 * @example
 * @Controller('articles')
 * @UseGuards(JwtAuthGuard)
 * export class ArticlesController {
 *   // All routes require valid JWT
 * }
 * 
 * // Or per method:
 * @Get('profile')
 * @UseGuards(JwtAuthGuard)
 * async getProfile(@Req() req) {
 *   return req.user; // JWT payload attached
 * }
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
