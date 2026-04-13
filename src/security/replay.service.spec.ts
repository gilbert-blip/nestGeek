import { ReplayProtectionService } from './replay.service';

describe('ReplayProtectionService', () => {
  const configService = {
    get: jest.fn((key: string, fallback?: unknown) => fallback),
  };
  const cacheService = {
    get: jest.fn(),
    set: jest.fn(),
  };

  let service: ReplayProtectionService;

  beforeEach(() => {
    jest.clearAllMocks();
    cacheService.get.mockResolvedValue(null);
    cacheService.set.mockResolvedValue(undefined);
    service = new ReplayProtectionService(configService as any, cacheService as any);
  });

  it('accepts a nonce once and rejects it on replay', async () => {
    await expect(service.validateNonce('nonce-1', 'user-1', '/articles')).resolves.toBe(true);

    cacheService.get.mockResolvedValueOnce({ nonce: 'nonce-1' });
    await expect(service.validateNonce('nonce-1', 'user-1', '/articles')).resolves.toBe(false);
  });

  it('generates UUID nonces', () => {
    expect(service.generateNonce()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
