import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ArticlesService {
  constructor(private prisma: PrismaService) {}

  async create(createArticleDto: any, authorId: string) {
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

  async findAll(page: number = 0, limit: number = 10, published?: boolean) {
    const where = published !== undefined ? { published } : {};
    
    const [articles, total] = await Promise.all([
      this.prisma.article.findMany({
        where,
        skip: page * limit,
        take: limit,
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
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.article.count({ where }),
    ]);

    return { articles, total };
  }

  async findOne(id: string) {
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

  async update(id: string, updateArticleDto: any, authorId: string) {
    // Check if the article belongs to the user
    const article = await this.prisma.article.findFirst({
      where: { id, authorId },
    });

    if (!article) {
      throw new Error('Article not found or access denied');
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

  async remove(id: string, authorId: string) {
    // Check if the article belongs to the user
    const article = await this.prisma.article.findFirst({
      where: { id, authorId },
    });

    if (!article) {
      throw new Error('Article not found or access denied');
    }

    return this.prisma.article.delete({
      where: { id },
    });
  }
}
