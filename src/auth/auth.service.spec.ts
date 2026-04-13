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

import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { TrustTier } from '../security/guards/tiered-security.guard';

describe('AuthService', () => {
  const usersService = {
    findByEmail: jest.fn(),
    create: jest.fn(),
  };
  const jweService = {
    encrypt: jest.fn().mockResolvedValue('encrypted-token'),
  };
  const configService = {
    get: jest.fn((key: string, fallback?: string) => {
      if (key === 'JWT_EXPIRES_IN') return '1h';
      return fallback;
    }),
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(usersService as any, jweService as any, configService as any);
  });

  it('validates a user and strips the password', async () => {
    const hashedPassword = await bcrypt.hash('secret123', 1);
    usersService.findByEmail.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      password: hashedPassword,
      firstName: 'Test',
      lastName: 'User',
    });

    await expect(service.validateUser('user@example.com', 'secret123')).resolves.toEqual({
      id: 'user-1',
      email: 'user@example.com',
      firstName: 'Test',
      lastName: 'User',
    });
  });

  it('throws on invalid credentials', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    await expect(service.validateUser('user@example.com', 'wrong')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns a JWE access token on login', async () => {
    const result = await service.login(
      {
        id: 'user-1',
        email: 'user@example.com',
        firstName: 'Test',
        lastName: 'User',
      },
      'fingerprint-hash',
    );

    expect(jweService.encrypt).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: 'user-1',
        email: 'user@example.com',
        firstName: 'Test',
        lastName: 'User',
        tier: TrustTier.AUTHENTICATED,
        roles: ['user'],
        scopes: ['read:articles', 'write:articles', 'read:profile'],
        fingerprint: 'fingerprint-hash',
      }),
    );
    expect(result.access_token).toBe('encrypted-token');
    expect(result.user.id).toBe('user-1');
  });

  it('throws when registering a duplicate email', async () => {
    usersService.findByEmail.mockResolvedValue({ id: 'existing-user' });
    await expect(service.register({ email: 'user@example.com' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('delegates user creation to UsersService', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.create.mockResolvedValue({ id: 'new-user', email: 'user@example.com' });

    await expect(service.register({ email: 'user@example.com', password: 'secret123' })).resolves.toEqual({
      id: 'new-user',
      email: 'user@example.com',
    });
  });
});
