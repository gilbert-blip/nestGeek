/**
 * @fileoverview User Login Data Transfer Object
 * @module auth/dto
 * @description Defines the data structure and validation rules for user login requests
 * @requires @nestjs/swagger
 * @requires class-validator
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString } from 'class-validator';

/**
 * User Login DTO
 * @class LoginDto
 * @description Data transfer object for user authentication with validation rules
 * @example
 * const loginDto: LoginDto = {
 *   email: 'john.doe@example.com',
 *   password: 'password123'
 * };
 */
export class LoginDto {
  /**
   * User email address
   * @property {string} email
   * @validation Must be a valid email format
   * @swagger Example: 'john.doe@example.com'
   */
  @ApiProperty({ 
    example: 'john.doe@example.com',
    description: 'Registered user email address'
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  /**
   * User password
   * @property {string} password
   * @validation Required string
   * @swagger Example: 'password123'
   */
  @ApiProperty({ 
    example: 'password123',
    description: 'User password'
  })
  @IsString({ message: 'Password must be a string' })
  password: string;
}
