/**
 * @fileoverview Articles Module - Feature Module
 * @module articles
 * @description Feature module for article management with CRUD operations and ownership controls
 * @requires @nestjs/common
 * @requires ./articles.controller
 * @requires ./articles.service
 */

import { Module } from '@nestjs/common';
import { ArticlesController } from './articles.controller';
import { ArticlesService } from './articles.service';

/**
 * Articles Feature Module
 * @module ArticlesModule
 * @description Aggregates articles feature components: controller and service
 * @example
 * // In AppModule:
 * imports: [ArticlesModule]
 */
@Module({
  controllers: [ArticlesController],
  providers: [ArticlesService],
})
export class ArticlesModule {}
