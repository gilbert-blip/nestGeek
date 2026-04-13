jest.mock('jose', () => ({
  CompactEncrypt: class {
    setProtectedHeader() {
      return this;
    }

    async encrypt() {
      return 'mock-jwe';
    }
  },
  compactDecrypt: jest.fn().mockResolvedValue({
    plaintext: Buffer.from('{}'),
  }),
}));

import { UnauthorizedException } from '@nestjs/common';
import { LocalStrategy } from './local.strategy';

describe('LocalStrategy', () => {
  const authService = {
    validateUser: jest.fn(),
  };

  let strategy: LocalStrategy;

  beforeEach(() => {
    jest.clearAllMocks();
    strategy = new LocalStrategy(authService as any);
  });

  it('returns the validated user', async () => {
    authService.validateUser.mockResolvedValue({ id: 'user-1' });
    await expect(strategy.validate('user@example.com', 'secret123')).resolves.toEqual({ id: 'user-1' });
  });

  it('throws when credentials are invalid', async () => {
    authService.validateUser.mockResolvedValue(null);
    await expect(strategy.validate('user@example.com', 'secret123')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
