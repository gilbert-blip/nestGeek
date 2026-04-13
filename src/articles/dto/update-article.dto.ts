/**
 * @fileoverview Update Article Data Transfer Object
 * @module articles/dto
 * @description Defines the data structure for updating existing articles
 * @requires @nestjs/swagger
 * @requires class-validator
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean } from 'class-validator';

/**
 * Update Article DTO
 * @class UpdateArticleDto
 * @description Data transfer object for article updates - all fields are optional
 * @example
 * const updateArticleDto: UpdateArticleDto = {
 *   title: 'Updated Title'
 * };
 * 
 * // Or update multiple fields:
 * const updateArticleDto: UpdateArticleDto = {
 *   title: 'New Title',
 *   content: 'Updated content',
 *   published: true
 * };
 */
export class UpdateArticleDto {
  /**
   * Article title
   * @property {string} [title]
   * @validation Optional string
   * @swagger Example: 'Updated Article Title', required: false
   */
  @ApiProperty({ 
    example: 'Updated Article Title', 
    required: false,
    description: 'Updated article title - optional'
  })
  @IsString({ message: 'Title must be a string' })
  @IsOptional()
  title?: string;

  /**
   * Article content
   * @property {string} [content]
   * @validation Optional string
   * @swagger Example: 'Updated content...', required: false
   */
  @ApiProperty({ 
    example: 'Updated content...', 
    required: false,
    description: 'Updated article content - optional'
  })
  @IsString({ message: 'Content must be a string' })
  @IsOptional()
  content?: string;

  /**
   * Published status
   * @property {boolean} [published]
   * @validation Optional boolean
   * @swagger Example: true, required: false
   */
  @ApiProperty({ 
    example: true, 
    required: false,
    description: 'Updated publication status - optional'
  })
  @IsBoolean({ message: 'Published must be a boolean' })
  @IsOptional()
  published?: boolean;
}
