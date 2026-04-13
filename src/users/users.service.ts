/**
 * @fileoverview Users Service - User Management Business Logic
 * @module users/service
 * @description Handles user CRUD operations with password hashing
 * @requires @nestjs/common
 * @requires @prisma/client
 * @requires bcrypt
 * @requires ../database/prisma.service
 */

import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

/**
 * User Create Input Interface
 * @interface CreateUserInput
 */
interface CreateUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

/**
 * Users Business Logic Service
 * @class UsersService
 * @description Handles user creation, retrieval, and password management
 * @example
 * constructor(private usersService: UsersService) {}
 * 
 * // Create user:
 * const user = await this.usersService.create({ email, password, firstName, lastName });
 * 
 * // Find by email:
 * const user = await this.usersService.findByEmail(email);
 */
@Injectable()
export class UsersService {
  /**
   * bcrypt salt rounds for password hashing
   * @private
   * @constant {number}
   * @default 10
   */
  private readonly SALT_ROUNDS = 10;

  /**
   * Creates an instance of UsersService
   * @constructor
   * @param {PrismaService} prisma - Database service for user operations
   */
  constructor(private prisma: PrismaService) {}

  /**
   * Create new user with hashed password
   * @method create
   * @async
   * @param {CreateUserInput} data - User creation data with plain password
   * @returns {Promise<Omit<User, 'password'>>} Created user without password field
   * @throws {ConflictException} If email is already registered
   * @description Creates user with bcrypt hashed password, validates email uniqueness
   * @example
   * const newUser = await usersService.create({
   *   email: 'new@example.com',
   *   password: 'plainpassword',
   *   firstName: 'John',
   *   lastName: 'Doe'
   * });
   * // Returns: { id: '123', email: 'new@example.com', firstName: 'John', ... }
   * // Password is automatically hashed and excluded from response
   */
  async create(data: CreateUserInput): Promise<Omit<User, 'password'>> {
    // Check if user already exists
    const existingUser = await this.findByEmail(data.email);
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Hash password with bcrypt
    const hashedPassword = await bcrypt.hash(data.password, this.SALT_ROUNDS);

    // Create user in database
    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
      },
    });

    // Return user without password field
    const { password: _, ...result } = user;
    return result;
  }

  /**
   * Find user by email address
   * @method findByEmail
   * @async
   * @param {string} email - User email address to search
   * @returns {Promise<User | null>} User object or null if not found
   * @description Retrieves user by email including password for authentication
   * @example
   * const user = await usersService.findByEmail('test@example.com');
   * // Returns: { id: '123', email: 'test@example.com', password: 'hashed...', ... } or null
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  /**
   * Find user by ID
   * @method findById
   * @async
   * @param {string} id - User ID to search
   * @returns {Promise<User | null>} User object or null if not found
   * @description Retrieves user by ID
   * @example
   * const user = await usersService.findById('123');
   * // Returns: { id: '123', email: 'test@example.com', ... } or null
   */
  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  /**
   * Retrieve all users
   * @method findAll
   * @async
   * @returns {Promise<Array<Omit<User, 'password'>>>} Array of user objects without passwords
   * @description Retrieves all users with limited fields (password excluded)
   * @example
   * const users = await usersService.findAll();
   * // Returns: [{ id: '123', email: 'test@example.com', ... }, ...]
   */
  async findAll(): Promise<Array<Omit<User, 'password'>>> {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
