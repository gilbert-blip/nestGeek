/**
 * @fileoverview Users Module - User Management Feature
 * @module users
 * @description User management feature module providing user CRUD operations
 * @requires @nestjs/common
 * @requires ./users.service
 */

import { Module } from '@nestjs/common';
import { UsersService } from './users.service';

/**
 * Users Feature Module
 * @module UsersModule
 * @description Aggregates user management components and exports UsersService for use in AuthModule
 * @example
 * // In AppModule:
 * imports: [UsersModule]
 * 
 * // In other modules:
 * imports: [UsersModule] // To use UsersService
 */
@Module({
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
