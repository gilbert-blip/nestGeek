/**
 * @fileoverview Prisma ORM Service for Database Operations
 * @module database/prisma
 * @description Provides PrismaClient instance with lifecycle management for database connectivity
 * @requires @nestjs/common
 * @requires @prisma/client
 */

import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Prisma Service for database operations
 * @class PrismaService
 * @implements {OnModuleInit}
 * @implements {OnModuleDestroy}
 * @description Manages PrismaClient connection lifecycle with automatic connect/disconnect and query logging
 * @example
 * // In a service:
 * constructor(private prisma: PrismaService) {}
 * 
 * // Find users:
 * const users = await this.prisma.user.findMany();
 * 
 * // Create article:
 * const article = await this.prisma.article.create({ data: { title: 'Hello' } });
 */
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  
  /**
   * PrismaClient instance for database operations
   * @private
   * @type {PrismaClient}
   * @description Initialized with query logging for development and debugging
   */
  private prisma: PrismaClient;

  /**
   * Creates an instance of PrismaService
   * @constructor
   * @description Initializes PrismaClient with query logging enabled for all log levels
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-prismaclient/logging
   */
  constructor() {
    this.prisma = new PrismaClient({
      log: ['query', 'info', 'warn', 'error'],
    });
  }

  /**
   * Lifecycle hook called when module initializes
   * @async
   * @method onModuleInit
   * @returns {Promise<void>}
   * @throws {Error} If database connection fails - propagates to prevent application startup
   * @description Establishes connection to the database on application bootstrap
   * @example
   * // Automatically called by NestJS during application startup
   */
  async onModuleInit(): Promise<void> {
    try {
      await this.prisma.$connect();
      this.logger.log('Prisma connected successfully');
    } catch (error) {
      this.logger.error('Prisma connection error:', (error as Error).message);
      throw error;
    }
  }

  /**
   * Lifecycle hook called when module destroys
   * @async
   * @method onModuleDestroy
   * @returns {Promise<void>}
   * @description Gracefully disconnects from the database on application shutdown
   * @example
   * // Automatically called by NestJS during application teardown
   * await app.close(); // Triggers this method
   */
  async onModuleDestroy(): Promise<void> {
    await this.prisma.$disconnect();
    this.logger.log('Prisma disconnected gracefully');
  }

  /**
   * Gets the PrismaClient user model for User CRUD operations
   * @getter user
   * @returns {PrismaClient['user']} User model with type-safe database operations
   * @description Provides access to Prisma's User model for queries, creates, updates, and deletes
   * @example
   * // Find a user by ID:
   * const user = await prismaService.user.findUnique({ where: { id: '123' } });
   * 
   * // Find many users:
   * const users = await prismaService.user.findMany({ take: 10 });
   * 
   * // Create a user:
   * const newUser = await prismaService.user.create({
   *   data: { email: 'test@example.com', password: 'hashed', firstName: 'Test' }
   * });
   */
  get user(): PrismaClient['user'] {
    return this.prisma.user;
  }

  /**
   * Gets the PrismaClient article model for Article CRUD operations
   * @getter article
   * @returns {PrismaClient['article']} Article model with type-safe database operations
   * @description Provides access to Prisma's Article model for queries, creates, updates, and deletes
   * @example
   * // Find published articles:
   * const articles = await prismaService.article.findMany({
   *   where: { published: true },
   *   include: { author: true }
   * });
   * 
   * // Create an article:
   * const article = await prismaService.article.create({
   *   data: { title: 'Hello World', content: 'Content', authorId: 'user123' }
   * });
   */
  get article(): PrismaClient['article'] {
    return this.prisma.article;
  }

  /**
   * Gets the PrismaClient userPii model for Encrypted Data CRUD
   */
  get userPii(): PrismaClient['userPii'] {
    return this.prisma.userPii;
  }

  /**
   * Gets the raw PrismaClient $connect method
   * @getter $connect
   * @returns {PrismaClient['$connect']} Connection method for manual connection control
   * @description Exposes Prisma's native connect method (rarely needed as connection is automatic)
   * @deprecated Prefer using onModuleInit lifecycle hook instead
   * @example
   * // Manual connection (not recommended):
   * await prismaService.$connect();
   */
  get $connect(): PrismaClient['$connect'] {
    return this.prisma.$connect.bind(this.prisma);
  }

  /**
   * Gets the raw PrismaClient $disconnect method
   * @getter $disconnect
   * @returns {PrismaClient['$disconnect']} Disconnection method for manual disconnection control
   * @description Exposes Prisma's native disconnect method (rarely needed as disconnection is automatic)
   * @deprecated Prefer using onModuleDestroy lifecycle hook instead
   * @example
   * // Manual disconnection (not recommended):
   * await prismaService.$disconnect();
   */
  get $disconnect(): PrismaClient['$disconnect'] {
    return this.prisma.$disconnect.bind(this.prisma);
  }
}
