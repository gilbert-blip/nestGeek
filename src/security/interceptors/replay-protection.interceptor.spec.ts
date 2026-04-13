import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { of } from 'rxjs';
import { ReplayProtectionInterceptor } from './replay-protection.interceptor';

describe('ReplayProtectionInterceptor', () => {
  const replay = { validateNonce: jest.fn() };
  const config = {
    get: jest.fn((key: string, def?: unknown) => {
      if (key === 'REPLAY_PROTECTION_ENABLED') return 'true';
      if (key === 'REPLAY_MAX_TIMESTAMP_SKEW_MS') return 300_000;
      return def;
    }),
  };

  const makeCtx = (req: Record<string, unknown>) =>
    ({
      switchToHttp: () => ({ getRequest: () => req }),
    }) as any;

  beforeEach(() => {
    jest.clearAllMocks();
    replay.validateNonce.mockResolvedValue(true);
  });

  it('skips GET', async () => {
    const i = new ReplayProtectionInterceptor(replay as any, config as any);
    const next = { handle: () => of('ok') };
    await expect(
      i.intercept(makeCtx({ method: 'GET' }), next as any),
    ).resolves.toBeTruthy();
    expect(replay.validateNonce).not.toHaveBeenCalled();
  });

  it('skips auth register/login', async () => {
    const i = new ReplayProtectionInterceptor(replay as any, config as any);
    const next = { handle: () => of('ok') };
    await expect(
      i.intercept(makeCtx({ method: 'POST', originalUrl: '/auth/login' }), next as any),
    ).resolves.toBeTruthy();
  });

  it('requires nonce headers for authenticated mutations', async () => {
    const i = new ReplayProtectionInterceptor(replay as any, config as any);
    const next = { handle: () => of('ok') };
    await expect(
      i.intercept(
        makeCtx({
          method: 'POST',
          originalUrl: '/articles',
          path: '/articles',
          user: { id: 'u1' },
          headers: {},
        }),
        next as any,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('validates nonce and timestamp', async () => {
    const i = new ReplayProtectionInterceptor(replay as any, config as any);
    const next = { handle: () => of('ok') };
    const ts = String(Date.now());
    await i.intercept(
      makeCtx({
        method: 'POST',
        originalUrl: '/articles',
        path: '/articles',
        user: { id: 'u1' },
        headers: { 'x-request-nonce': 'n1', 'x-request-timestamp': ts },
      }),
      next as any,
    );
    expect(replay.validateNonce).toHaveBeenCalledWith('n1', 'u1', '/articles');
  });

  it('throws Forbidden on replay', async () => {
    replay.validateNonce.mockResolvedValue(false);
    const i = new ReplayProtectionInterceptor(replay as any, config as any);
    const next = { handle: () => of('ok') };
    const ts = String(Date.now());
    await expect(
      i.intercept(
        makeCtx({
          method: 'POST',
          originalUrl: '/articles',
          path: '/articles',
          user: { id: 'u1' },
          headers: { 'x-request-nonce': 'n1', 'x-request-timestamp': ts },
        }),
        next as any,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
