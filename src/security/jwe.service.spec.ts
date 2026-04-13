jest.mock('jose', () => ({
  CompactEncrypt: class {
    constructor(private readonly payload: Uint8Array) {}

    setProtectedHeader() {
      return this;
    }

    async encrypt() {
      return `a.${Buffer.from(this.payload).toString('base64url')}.c.d.e`;
    }
  },
  compactDecrypt: jest.fn(async (token: string) => {
    const encoded = token.split('.')[1];
    return {
      plaintext: Buffer.from(encoded, 'base64url'),
    };
  }),
}));

import { JweService } from './jwe.service';
import { TrustTier } from './guards/tiered-security.guard';

describe('JweService', () => {
  const configService = {
    get: jest.fn((key: string, fallback?: unknown) => {
      if (key === 'JWE_SECRET_KEY') {
        return '12345678901234567890123456789012';
      }

      return fallback;
    }),
  };

  let service: JweService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new JweService(configService as any);
  });

  it('encrypts and decrypts payloads', async () => {
    const payload = {
      sub: 'user-1',
      email: 'user@example.com',
      firstName: 'Test',
      lastName: 'User',
      tier: TrustTier.AUTHENTICATED,
      roles: ['user'],
      scopes: ['articles:read'],
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60,
    };

    const token = await service.encrypt(payload);
    expect(service.isValidJwe(token)).toBe(true);
    await expect(service.decrypt(token)).resolves.toEqual(payload);
  });
});
