import { NotFoundException } from '@nestjs/common';
import { ArticlesService } from './articles.service';

describe('ArticlesService', () => {
  const prisma = {
    article: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const cacheService = {
    get: jest.fn(),
    set: jest.fn(),
  };

  let service: ArticlesService;

  beforeEach(() => {
    jest.clearAllMocks();
    cacheService.get.mockResolvedValue(null);
    cacheService.set.mockResolvedValue(undefined);
    service = new ArticlesService(prisma as any, cacheService as any);
  });

  it('creates an article and bumps the cache version', async () => {
    prisma.article.create.mockResolvedValue({ id: 'article-1', author: { id: 'user-1' } });

    await expect(service.create({ title: 'Test' }, 'user-1')).resolves.toEqual({
      id: 'article-1',
      author: { id: 'user-1' },
    });
    expect(cacheService.set).toHaveBeenCalledWith('articles:version', 2, 86400);
  });

  it('returns cached article lists when present', async () => {
    cacheService.get.mockResolvedValueOnce(3).mockResolvedValueOnce({ articles: [], total: 0 });
    await expect(service.findAll(0, 10, true)).resolves.toEqual({ articles: [], total: 0 });
    expect(prisma.article.findMany).not.toHaveBeenCalled();
  });

  it('loads article lists from Prisma and caches them', async () => {
    cacheService.get.mockResolvedValueOnce(1).mockResolvedValueOnce(null);
    prisma.article.findMany.mockResolvedValue([{ id: 'article-1' }]);
    prisma.article.count.mockResolvedValue(1);

    await expect(service.findAll(0, 10, true)).resolves.toEqual({
      articles: [{ id: 'article-1' }],
      total: 1,
    });
    expect(cacheService.set).toHaveBeenCalledWith(
      'articles:list:v1:page:0:limit:10:published:true',
      { articles: [{ id: 'article-1' }], total: 1 },
      120,
    );
  });

  it('returns a cached article item when present', async () => {
    cacheService.get.mockResolvedValueOnce(2).mockResolvedValueOnce({ id: 'article-1' });
    await expect(service.findOne('article-1')).resolves.toEqual({ id: 'article-1' });
    expect(prisma.article.findUnique).not.toHaveBeenCalled();
  });

  it('throws when updating a non-owned article', async () => {
    prisma.article.findFirst.mockResolvedValue(null);
    await expect(service.update('article-1', { title: 'Updated' }, 'user-1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates and deletes owned articles', async () => {
    prisma.article.findFirst.mockResolvedValue({ id: 'article-1', authorId: 'user-1' });
    prisma.article.update.mockResolvedValue({ id: 'article-1', author: { id: 'user-1' } });
    prisma.article.delete.mockResolvedValue({ id: 'article-1' });

    await expect(service.update('article-1', { title: 'Updated' }, 'user-1')).resolves.toEqual({
      id: 'article-1',
      author: { id: 'user-1' },
    });
    await expect(service.remove('article-1', 'user-1')).resolves.toEqual({ id: 'article-1' });
  });
});
