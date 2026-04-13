import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TieredSecurityGuard, TrustTier } from './tiered-security.guard';

describe('TieredSecurityGuard', () => {
  const jwe = { decrypt: jest.fn() };
  const fingerprint = {
    resolveRequestFingerprint: jest.fn(),
    validate: jest.fn(),
  };

  const createGuard = (handlerTier?: TrustTier) => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === 'trustTier') return handlerTier;
        return undefined;
      }),
    } as unknown as Reflector;
    return new TieredSecurityGuard(reflector, jwe as any, fingerprint as any);
  };

  const ctx = (req: Record<string, unknown>): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('allows public routes without a token', async () => {
    const guard = createGuard(TrustTier.PUBLIC);
    await expect(guard.canActivate(ctx({ method: 'GET' }))).resolves.toBe(true);
    expect(jwe.decrypt).not.toHaveBeenCalled();
  });

  it('allows missing tier metadata (treated as public)', async () => {
    const guard = createGuard(undefined);
    await expect(guard.canActivate(ctx({}))).resolves.toBe(true);
  });

  it('rejects authenticated routes without bearer token', async () => {
    const guard = createGuard(TrustTier.AUTHENTICATED);
    await expect(guard.canActivate(ctx({ headers: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('decrypts JWE, attaches user, and enforces tier', async () => {
    const now = Math.floor(Date.now() / 1000) + 120;
    jwe.decrypt.mockResolvedValue({
      sub: 'u1',
      email: 'a@b.com',
      firstName: 'A',
      lastName: 'B',
      tier: TrustTier.AUTHENTICATED,
      roles: ['user'],
      scopes: ['read:articles'],
      iat: now - 60,
      exp: now,
      fingerprint: 'fp1',
    });
    fingerprint.resolveRequestFingerprint.mockReturnValue('fp1');
    fingerprint.validate.mockReturnValue(true);

    const req: Record<string, unknown> = {
      headers: { authorization: 'Bearer token' },
    };
    const guard = createGuard(TrustTier.AUTHENTICATED);
    await expect(guard.canActivate(ctx(req))).resolves.toBe(true);
    expect((req as { user: { userId: string } }).user.userId).toBe('u1');
  });

  it('rejects when fingerprint does not match', async () => {
    const now = Math.floor(Date.now() / 1000) + 120;
    jwe.decrypt.mockResolvedValue({
      sub: 'u1',
      email: 'a@b.com',
      tier: TrustTier.AUTHENTICATED,
      roles: ['user'],
      scopes: [],
      iat: now - 60,
      exp: now,
      fingerprint: 'fp1',
    });
    fingerprint.resolveRequestFingerprint.mockReturnValue('other');
    fingerprint.validate.mockReturnValue(false);

    const guard = createGuard(TrustTier.AUTHENTICATED);
    await expect(
      guard.canActivate(ctx({ headers: { authorization: 'Bearer t' } })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
