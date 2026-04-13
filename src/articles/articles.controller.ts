/**
 * @fileoverview Articles Controller - Article Management Endpoints
 * @module articles/controller
 * @description Handles CRUD operations for articles with JSON:API formatting and JWT authentication
 * @requires @nestjs/common
 * @requires @nestjs/swagger
 * @requires ./articles.service
 * @requires ../security/decorators/security.decorators
 * @requires ./dto/create-article.dto
 * @requires ./dto/update-article.dto
 */

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ApiJweMutatingSecurity, ApiJweReadSecurity } from '../docs/swagger-security.decorators';
import { ArticlesService } from './articles.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { Authenticated } from '../security/decorators/security.decorators';

/**
 * Articles REST Controller
 * @class ArticlesController
 * @description CRUD controller for article management with JSON:API specification responses
 * @Authenticated() — JWE bearer + tiered security
 * @swagger /api
 * @example
 * @Controller('articles')
 * @Authenticated()
 * export class ArticlesController {
 *   // Create: POST /articles
 *   // Read:   GET /articles, GET /articles/:id
 *   // Update: PATCH /articles/:id
 *   // Delete: DELETE /articles/:id
 * }
 */
@ApiTags('articles')
@Controller('articles')
@Authenticated()
export class ArticlesController {
  /**
   * Creates an instance of ArticlesController
   * @constructor
   * @param {ArticlesService} articlesService - Service for article business logic
   */
  constructor(private readonly articlesService: ArticlesService) {}

  /**
   * Create new article
   * @method create
   * @post /articles
   * @param {CreateArticleDto} createArticleDto - Article creation data
   * @param {Request} req - Express request with authenticated user
   * @returns {Promise<any>} Created article in JSON:API format with author relationship
   * @throws {UnauthorizedException} If JWT token is missing or invalid
   * @useGuards JwtAuthGuard
   * @swagger 201 - Article created successfully
   * @swagger 401 - Unauthorized - invalid JWT
   * @description Creates new article with current user as author
   * @example
   * // Request:
   * POST /articles
   * Authorization: Bearer <jwt-token>
   * { "title": "My Article", "content": "Article content", "published": true }
   * 
   * // Response 201:
   * {
   *   "data": {
   *     "type": "articles",
   *     "id": "cmn123...",
   *     "attributes": { "title": "My Article", ... },
   *     "relationships": { "author": { "data": { "type": "users", "id": "..." } } }
   *   }
   * }
   */
  @Post()
  @ApiJweMutatingSecurity()
  @ApiOperation({ summary: 'Create a new article' })
  @ApiResponse({ status: 201, description: 'Article successfully created.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async create(@Body() createArticleDto: CreateArticleDto, @Request() req) {
    const article = await this.articlesService.create(createArticleDto, req.user.id);
    
    return {
      data: {
        type: 'articles',
        id: article.id,
        attributes: {
          title: article.title,
          content: article.content,
          published: article.published,
          createdAt: article.createdAt,
          updatedAt: article.updatedAt,
        },
        relationships: {
          author: {
            data: {
              type: 'users',
              id: article.author.id,
            },
          },
        },
        links: {
          self: `/articles/${article.id}`,
        },
      },
      included: [
        {
          type: 'users',
          id: article.author.id,
          attributes: {
            email: article.author.email,
            firstName: article.author.firstName,
            lastName: article.author.lastName,
          },
        },
      ],
    };
  }

  /**
   * List all articles with pagination
   * @method findAll
   * @get /articles
   * @param {string} pageOffset - Pagination offset (default: '0')
   * @param {string} pageLimit - Items per page (default: '10')
   * @param {string} published - Filter by published status (optional)
   * @returns {Promise<any>} Paginated articles list with JSON:API format
   * @throws {UnauthorizedException} If JWT token is missing or invalid
   * @useGuards JwtAuthGuard
   * @swagger 200 - Articles retrieved with pagination links
   * @swagger 401 - Unauthorized - invalid JWT
   * @description Retrieves paginated articles with filtering and includes author data
   * @example
   * // Request:
   * GET /articles?page[offset]=0&page[limit]=10&published=true
   * Authorization: Bearer <jwt-token>
   * 
   * // Response 200:
   * {
   *   "links": { "self": "/articles?page[offset]=0...", "next": "/articles?page[offset]=1..." },
   *   "data": [{ "type": "articles", "id": "...", "attributes": {...} }],
   *   "meta": { "total": 50, "page": 0, "limit": 10 }
   * }
   */
  @Get()
  @ApiJweReadSecurity()
  @ApiOperation({ summary: 'Get all articles' })
  @ApiQuery({ name: 'page[offset]', required: false, description: 'Page offset for pagination' })
  @ApiQuery({ name: 'page[limit]', required: false, description: 'Number of items per page' })
  @ApiQuery({ name: 'published', required: false, description: 'Filter by published status' })
  @ApiResponse({ status: 200, description: 'Articles retrieved successfully.' })
  async findAll(
    @Query('page[offset]') pageOffset: string = '0',
    @Query('page[limit]') pageLimit: string = '10',
    @Query('published') published?: string,
  ) {
    const page = parseInt(pageOffset) || 0;
    const limit = parseInt(pageLimit) || 10;
    const publishedFilter = published !== undefined ? published === 'true' : undefined;
    
    const { articles, total } = await this.articlesService.findAll(page, limit, publishedFilter);
    
    const baseUrl = '/articles';
    const totalPages = Math.ceil(total / limit);
    
    const links: any = {
      self: `${baseUrl}?page[offset]=${page}&page[limit]=${limit}`,
    };
    
    if (publishedFilter !== undefined) {
      links.self += `&published=${publishedFilter}`;
    }
    
    if (page > 0) {
      links.first = `${baseUrl}?page[offset]=0&page[limit]=${limit}${publishedFilter !== undefined ? `&published=${publishedFilter}` : ''}`;
      links.prev = `${baseUrl}?page[offset]=${Math.max(0, page - 1)}&page[limit]=${limit}${publishedFilter !== undefined ? `&published=${publishedFilter}` : ''}`;
    }
    
    if (page < totalPages - 1) {
      links.next = `${baseUrl}?page[offset]=${page + 1}&page[limit]=${limit}${publishedFilter !== undefined ? `&published=${publishedFilter}` : ''}`;
      links.last = `${baseUrl}?page[offset]=${totalPages - 1}&page[limit]=${limit}${publishedFilter !== undefined ? `&published=${publishedFilter}` : ''}`;
    }

    const data = articles.map(article => ({
      type: 'articles',
      id: article.id,
      attributes: {
        title: article.title,
        content: article.content,
        published: article.published,
        createdAt: article.createdAt,
        updatedAt: article.updatedAt,
      },
      relationships: {
        author: {
          data: {
            type: 'users',
            id: article.author.id,
          },
        },
      },
      links: {
        self: `/articles/${article.id}`,
      },
    }));

    const included = articles.map(article => ({
      type: 'users',
      id: article.author.id,
      attributes: {
        email: article.author.email,
        firstName: article.author.firstName,
        lastName: article.author.lastName,
      },
    }));

    return {
      links,
      data,
      included,
      meta: {
        total,
        page,
        limit,
      },
    };
  }

  /**
   * Get single article by ID
   * @method findOne
   * @get /articles/:id
   * @param {string} id - Article unique identifier (CUID)
   * @returns {Promise<any>} Article in JSON:API format or 404 error
   * @throws {UnauthorizedException} If JWT token is missing or invalid
   * @useGuards JwtAuthGuard
   * @swagger 200 - Article retrieved successfully
   * @swagger 401 - Unauthorized - invalid JWT
   * @swagger 404 - Article not found
   * @description Retrieves specific article by ID with author relationship
   * @example
   * // Request:
   * GET /articles/cmn123xyz
   * Authorization: Bearer <jwt-token>
   * 
   * // Response 200:
   * {
   *   "data": { "type": "articles", "id": "cmn123xyz", "attributes": {...} }
   * }
   * 
   * // Response 404:
   * { "errors": [{ "status": "404", "title": "Not Found", "detail": "Article not found" }] }
   */
  @Get(':id')
  @ApiJweReadSecurity()
  @ApiOperation({ summary: 'Get a single article by ID' })
  @ApiResponse({ status: 200, description: 'Article retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Article not found.' })
  async findOne(@Param('id') id: string) {
    const article = await this.articlesService.findOne(id);
    
    if (!article) {
      return {
        errors: [
          {
            status: '404',
            title: 'Not Found',
            detail: 'Article not found',
          },
        ],
      };
    }

    return {
      data: {
        type: 'articles',
        id: article.id,
        attributes: {
          title: article.title,
          content: article.content,
          published: article.published,
          createdAt: article.createdAt,
          updatedAt: article.updatedAt,
        },
        relationships: {
          author: {
            data: {
              type: 'users',
              id: article.author.id,
            },
            links: {
              self: `/articles/${article.id}/relationships/author`,
              related: `/articles/${article.id}/author`,
            },
          },
        },
        links: {
          self: `/articles/${article.id}`,
        },
      },
      included: [
        {
          type: 'users',
          id: article.author.id,
          attributes: {
            email: article.author.email,
            firstName: article.author.firstName,
            lastName: article.author.lastName,
          },
          links: {
            self: `/users/${article.author.id}`,
          },
        },
      ],
    };
  }

  /**
   * Update existing article
   * @method update
   * @patch /articles/:id
   * @param {string} id - Article unique identifier (CUID)
   * @param {UpdateArticleDto} updateArticleDto - Article update data
   * @param {Request} req - Express request with authenticated user
   * @returns {Promise<any>} Updated article in JSON:API format
   * @throws {UnauthorizedException} If JWT token is missing or invalid
   * @throws {ForbiddenException} If user doesn't own the article
   * @useGuards JwtAuthGuard
   * @swagger 200 - Article updated successfully
   * @swagger 401 - Unauthorized - invalid JWT
   * @swagger 403 - Access denied - user not article owner
   * @swagger 404 - Article not found
   * @description Updates article if authenticated user is the author
   * @example
   * // Request:
   * PATCH /articles/cmn123xyz
   * Authorization: Bearer <jwt-token>
   * { "title": "Updated Title" }
   * 
   * // Response 200:
   * { "data": { "type": "articles", "id": "cmn123xyz", "attributes": { "title": "Updated Title" } } }
   */
  @Patch(':id')
  @ApiJweMutatingSecurity()
  @ApiOperation({ summary: 'Update an article' })
  @ApiResponse({ status: 200, description: 'Article successfully updated.' })
  @ApiResponse({ status: 404, description: 'Article not found.' })
  @ApiResponse({ status: 403, description: 'Access denied.' })
  async update(
    @Param('id') id: string,
    @Body() updateArticleDto: UpdateArticleDto,
    @Request() req,
  ) {
    try {
      const article = await this.articlesService.update(id, updateArticleDto, req.user.id);
      
      return {
        data: {
          type: 'articles',
          id: article.id,
          attributes: {
            title: article.title,
            content: article.content,
            published: article.published,
            createdAt: article.createdAt,
            updatedAt: article.updatedAt,
          },
          relationships: {
            author: {
              data: {
                type: 'users',
                id: article.author.id,
              },
            },
          },
          links: {
            self: `/articles/${article.id}`,
          },
        },
        included: [
          {
            type: 'users',
            id: article.author.id,
            attributes: {
              email: article.author.email,
              firstName: article.author.firstName,
              lastName: article.author.lastName,
            },
          },
        ],
      };
    } catch (error) {
      return {
        errors: [
          {
            status: '404',
            title: 'Not Found',
            detail: (error as Error).message,
          },
        ],
      };
    }
  }

  /**
   * Delete article
   * @method remove
   * @delete /articles/:id
   * @param {string} id - Article unique identifier (CUID)
   * @param {Request} req - Express request with authenticated user
   * @returns {Promise<any>} Deletion confirmation message
   * @throws {UnauthorizedException} If JWT token is missing or invalid
   * @throws {ForbiddenException} If user doesn't own the article
   * @useGuards JwtAuthGuard
   * @swagger 200 - Article deleted successfully
   * @swagger 401 - Unauthorized - invalid JWT
   * @swagger 403 - Access denied - user not article owner
   * @swagger 404 - Article not found
   * @description Deletes article if authenticated user is the author
   * @example
   * // Request:
   * DELETE /articles/cmn123xyz
   * Authorization: Bearer <jwt-token>
   * 
   * // Response 200:
   * { "meta": { "message": "Article successfully deleted" } }
   */
  @Delete(':id')
  @ApiJweMutatingSecurity()
  @ApiOperation({ summary: 'Delete an article' })
  @ApiResponse({ status: 200, description: 'Article successfully deleted.' })
  @ApiResponse({ status: 404, description: 'Article not found.' })
  @ApiResponse({ status: 403, description: 'Access denied.' })
  async remove(@Param('id') id: string, @Request() req) {
    try {
      await this.articlesService.remove(id, req.user.id);
      return {
        meta: {
          message: 'Article successfully deleted',
        },
      };
    } catch (error) {
      return {
        errors: [
          {
            status: '404',
            title: 'Not Found',
            detail: (error as Error).message,
          },
        ],
      };
    }
  }
}
