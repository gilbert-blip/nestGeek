/**
 * @fileoverview Create Article Data Transfer Object
 * @module articles/dto
 * @description Defines the data structure for creating new articles
 * @requires @nestjs/swagger
 * @requires class-validator
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean } from 'class-validator';

/**
 * Create Article DTO
 * @class CreateArticleDto
 * @description Data transfer object for article creation with validation rules
 * @example
 * const createArticleDto: CreateArticleDto = {
 *   title: 'My First Article',
 *   content: 'This is the content of my article...',
 *   published: true
 * };
 */
export class CreateArticleDto {
  /**
   * Article title
   * @property {string} title
   * @validation Required string
   * @swagger Example: 'My First Article'
   */
  @ApiProperty({ 
    example: 'My First Article',
    description: 'Article title - required'
  })
  @IsString({ message: 'Title must be a string' })
  title: string;

  /**
   * Article content
   * @property {string} [content]
   * @validation Optional string
   * @swagger Example: 'This is the content of my article...', required: false
   */
  @ApiProperty({ 
    example: 'This is the content of my article...', 
    required: false,
    description: 'Article content - optional'
  })
  @IsString({ message: 'Content must be a string' })
  @IsOptional()
  content?: string;

  /**
   * Published status
   * @property {boolean} [published]
   * @validation Optional boolean
   * @swagger Example: false, required: false
   */
  @ApiProperty({ 
    example: false, 
    required: false,
    description: 'Publication status - defaults to draft (false)'
  })
  @IsBoolean({ message: 'Published must be a boolean' })
  @IsOptional()
  published?: boolean;
}
