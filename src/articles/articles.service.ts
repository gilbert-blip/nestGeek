/**
 * @fileoverview Articles Service - Business Logic Layer
 * @module articles/service
 * @description Handles article CRUD operations with authorization checks and database interactions
 * @requires @nestjs/common
 * @requires @prisma/client
 * @requires ../database/prisma.service
 */

import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Article } from '@prisma/client';

/**
 * Paginated Articles Result Interface
 * @interface PaginatedArticles
 */
interface PaginatedArticles {
  /** Array of articles with author data */
  articles: (Article & { author: { id: string; email: string; firstName: string; lastName: string } })[];
  /** Total count of articles matching filter */
  total: number;
}

/**
 * Articles Business Logic Service
 * @class ArticlesService
 * @description Handles article CRUD operations with ownership verification and database queries
 * @example
 * constructor(private articlesService: ArticlesService) {}
 * 
 * // Create article:
 * const article = await this.articlesService.create(dto, userId);
 * 
 * // List with pagination:
 * const { articles, total } = await this.articlesService.findAll(0, 10, true);
 */
@Injectable()
export class ArticlesService {
  /**
   * Creates an instance of ArticlesService
   * @constructor
   * @param {PrismaService} prisma - Database service for article operations
   */
  constructor(private prisma: PrismaService) {}

  /**
   * Create new article
   * @method create
   * @async
   * @param {any} createArticleDto - Article creation data (title, content, published)
   * @param {string} authorId - ID of authenticated user creating the article
   * @returns {Promise<Article & {author: {...}}>} Created article with author data
   * @description Creates new article in database with author relationship
   * @example
   * const article = await articlesService.create(
   *   { title: 'Hello', content: 'World', published: true },
   *   'user123'
   * );
   * // Returns: { id: 'abc', title: 'Hello', author: { id: 'user123', email: '...' } }
   */
  async create(createArticleDto: any, authorId: string): Promise<Article & { author: { id: string; email: string; firstName: string; lastName: string } }> {
    return this.prisma.article.create({
      data: {
        ...createArticleDto,
        authorId,
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }

  /**
   * Find all articles with pagination
   * @method findAll
   * @async
   * @param {number} [page=0] - Page offset (0-based)
   * @param {number} [limit=10] - Items per page
   * @param {boolean} [published] - Filter by published status (optional)
   * @returns {Promise<PaginatedArticles>} Articles array and total count
   * @description Retrieves paginated articles with optional published filter
   * @example
   * const { articles, total } = await articlesService.findAll(0, 10, true);
   * // Returns: { articles: [...], total: 50 }
   */
  async findAll(page: number = 0, limit: number = 10, published?: boolean): Promise<PaginatedArticles> {
    const where = published !== undefined ? { published } : {};
    
    const [articles, total] = await Promise.all([
      this.prisma.article.findMany({
        where,
        skip: page * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
      this.prisma.article.count({ where }),
    ]);

    return { articles, total };
  }

  /**
   * Find single article by ID
   * @method findOne
   * @async
   * @param {string} id - Article unique identifier (CUID)
   * @returns {Promise<(Article & {author: {...}}) | null>} Article with author or null if not found
   * @description Retrieves single article by ID with author data
   * @example
   * const article = await articlesService.findOne('article123');
   * // Returns: { id: 'article123', title: 'Hello', author: {...} } or null
   */
  async findOne(id: string): Promise<(Article & { author: { id: string; email: string; firstName: string; lastName: string } }) | null> {
    return this.prisma.article.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }

  /**
   * Update article (owner only)
   * @method update
   * @async
   * @param {string} id - Article ID to update
   * @param {any} updateArticleDto - Article update data
   * @param {string} authorId - Authenticated user ID (must be owner)
   * @returns {Promise<Article & {author: {...}}>} Updated article with author
   * @throws {NotFoundException} If article not found
   * @throws {ForbiddenException} If user is not the article owner
   * @description Updates article if authenticated user is the author
   * @example
   * const article = await articlesService.update(
   *   'article123',
   *   { title: 'Updated' },
   *   'user123' // must be owner
   * );
   */
  async update(id: string, updateArticleDto: any, authorId: string): Promise<Article & { author: { id: string; email: string; firstName: string; lastName: string } }> {
    // Verify article ownership
    const existingArticle = await this.prisma.article.findFirst({
      where: { id, authorId },
    });

    if (!existingArticle) {
      throw new NotFoundException('Article not found or access denied');
    }

    return this.prisma.article.update({
      where: { id },
      data: updateArticleDto,
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }

  /**
   * Delete article (owner only)
   * @method remove
   * @async
   * @param {string} id - Article ID to delete
   * @param {string} authorId - Authenticated user ID (must be owner)
   * @returns {Promise<Article>} Deleted article
   * @throws {NotFoundException} If article not found
   * @throws {ForbiddenException} If user is not the article owner
   * @description Deletes article if authenticated user is the author
   * @example
   * await articlesService.remove('article123', 'user123'); // must be owner
   */
  async remove(id: string, authorId: string): Promise<Article> {
    // Verify article ownership
    const article = await this.prisma.article.findFirst({
      where: { id, authorId },
    });

    if (!article) {
      throw new NotFoundException('Article not found or access denied');
    }

    return this.prisma.article.delete({
      where: { id },
    });
  }
}
