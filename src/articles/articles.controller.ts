import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ArticlesService } from './articles.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

@ApiTags('articles')
@Controller('articles')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Post()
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

  @Get()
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

  @Get(':id')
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

  @Patch(':id')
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

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an article' })
  @ApiResponse({ status: 204, description: 'Article successfully deleted.' })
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
