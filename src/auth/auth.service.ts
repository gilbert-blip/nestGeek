/**
 * @fileoverview Authentication Service - Business Logic Layer
 * @module auth/service
 * @description Handles user authentication business logic including registration, password hashing, and JWT generation
 * @requires @nestjs/common
 * @requires @nestjs/jwt
 * @requires bcrypt
 * @requires ../users/users.service
 * @requires ./dto/register.dto
 */

import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';

/**
 * User payload interface for JWT token
 * @interface UserPayload
 */
interface UserPayload {
  /** User unique identifier */
  sub: string;
  /** User email address */
  email: string;
  /** User first name */
  firstName: string;
  /** User last name */
  lastName: string;
}

/**
 * Authentication Service
 * @class AuthService
 * @description Manages user registration, credential validation, and JWT token generation
 * @example
 * constructor(private authService: AuthService) {}
 * 
 * // Register user:
 * const user = await this.authService.register(registerDto);
 * 
 * // Validate user:
 * const validUser = await this.authService.validateUser(email, password);
 * 
 * // Generate token:
 * const token = await this.authService.login(user);
 */
@Injectable()
export class AuthService {
  /**
   * Creates an instance of AuthService
   * @constructor
   * @param {UsersService} usersService - User service for user CRUD operations
   * @param {JwtService} jwtService - JWT service for token generation
   */
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  /**
   * Validate user credentials
   * @method validateUser
   * @async
   * @param {string} email - User email address
   * @param {string} password - Plain text password to verify
   * @returns {Promise<any>} User object without password field
   * @throws {UnauthorizedException} If user not found or password doesn't match
   * @description Finds user by email and validates password using bcrypt comparison
   * @example
   * const user = await authService.validateUser('test@example.com', 'password123');
   * // Returns: { id: '123', email: 'test@example.com', firstName: 'Test', ... }
   * // Throws if invalid: UnauthorizedException: Invalid credentials
   */
  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);

    if (user && await bcrypt.compare(password, user.password)) {
      const { password: _, ...result } = user;
      return result;
    }

    throw new UnauthorizedException('Invalid credentials');
  }

  /**
   * Generate JWT access token for authenticated user
   * @method login
   * @async
   * @param {any} user - User object (without password)
   * @returns {Promise<{access_token: string, user: any}>} JWT token and user data
   * @description Creates signed JWT token containing user claims
   * @example
   * const result = await authService.login(user);
   * // Returns: {
   * //   access_token: 'eyJhbGciOiJIUzI1NiIs...',
   * //   user: { id: '123', email: 'test@example.com', ... }
   * // }
   */
  async login(user: any): Promise<{ access_token: string; user: any }> {
    const payload: UserPayload = { 
      sub: user.id, 
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        type: 'users',
        id: user.id,
        attributes: {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      },
    };
  }

  /**
   * Register new user account
   * @method register
   * @async
   * @param {any} createUserDto - User registration data
   * @returns {Promise<any>} Created user without password
   * @throws {ConflictException} If email is already registered
   * @description Creates new user with bcrypt hashed password, validates email uniqueness
   * @example
   * const newUser = await authService.register({
   *   email: 'new@example.com',
   *   password: 'password123',
   *   firstName: 'New',
   *   lastName: 'User'
   * });
   * // Returns: { id: '123', email: 'new@example.com', firstName: 'New', lastName: 'User', createdAt: ... }
   * // Throws if duplicate: ConflictException: Email already registered
   */
  async register(createUserDto: any): Promise<any> {
    // Check if user already exists
    const existingUser = await this.usersService.findByEmail(createUserDto.email);

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // UsersService.create hashes the password and omits it from the response.
    return this.usersService.create(createUserDto);
  }
}
