/**
 * @fileoverview User Registration Data Transfer Object
 * @module auth/dto
 * @description Defines the data structure and validation rules for user registration requests
 * @requires @nestjs/swagger
 * @requires class-validator
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

/**
 * User Registration DTO
 * @class RegisterDto
 * @description Data transfer object for user registration with validation rules and Swagger documentation
 * @example
 * const registerDto: RegisterDto = {
 *   email: 'john.doe@example.com',
 *   password: 'password123',
 *   firstName: 'John',
 *   lastName: 'Doe'
 * };
 */
export class RegisterDto {
  /**
   * User email address
   * @property {string} email
   * @validation Must be a valid email format
   * @swagger Example: 'john.doe@example.com'
   */
  @ApiProperty({ 
    example: 'john.doe@example.com',
    description: 'User email address - must be unique and valid format'
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  /**
   * User password
   * @property {string} password
   * @validation Minimum 6 characters
   * @swagger Example: 'password123', minimum: 6
   */
  @ApiProperty({ 
    example: 'password123', 
    minimum: 6,
    description: 'User password - minimum 6 characters'
  })
  @IsString({ message: 'Password must be a string' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password: string;

  /**
   * User first name
   * @property {string} firstName
   * @validation Required string
   * @swagger Example: 'John'
   */
  @ApiProperty({ 
    example: 'John',
    description: 'User first name'
  })
  @IsString({ message: 'First name must be a string' })
  firstName: string;

  /**
   * User last name
   * @property {string} lastName
   * @validation Required string
   * @swagger Example: 'Doe'
   */
  @ApiProperty({ 
    example: 'Doe',
    description: 'User last name'
  })
  @IsString({ message: 'Last name must be a string' })
  lastName: string;
}
