/**
 * @fileoverview Database Module - Prisma ORM Integration
 * @module database
 * @description Provides database connectivity through Prisma ORM with centralized service management
 */

import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Database Module for Prisma ORM
 * @module DatabaseModule
 * @description Configures and exports PrismaService for database operations across the application
 * @example
 * imports: [DatabaseModule]
 * // Then inject: constructor(private prisma: PrismaService) {}
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
