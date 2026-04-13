import { AppCacheService } from './cache.service';

describe('AppCacheService', () => {
  const configService = {
    get: jest.fn((key: string, fallback?: unknown) => fallback),
  };

  let service: AppCacheService;

  beforeEach(() => {
    jest.clearAllMocks();
    configService.get.mockImplementation((key: string, fallback?: unknown) => fallback);
    service = new AppCacheService(configService as any);
    service.onModuleInit();
  });

  it('stores and reads values with the in-memory fallback', async () => {
    await service.set('key', { value: 1 }, 10);
    await expect(service.get('key')).resolves.toEqual({ value: 1 });
  });

  it('deletes values', async () => {
    await service.set('key', 'value', 10);
    await service.del('key');
    await expect(service.get('key')).resolves.toBeNull();
  });

  it('resets the fallback store', async () => {
    await service.set('key', 'value', 10);
    await service.reset();
    await expect(service.get('key')).resolves.toBeNull();
  });
});
