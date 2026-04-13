import { AppThrottlerGuard } from './app-throttler.guard';

describe('AppThrottlerGuard', () => {
  let guard: AppThrottlerGuard;

  beforeEach(() => {
    guard = Object.create(AppThrottlerGuard.prototype);
  });

  it('prefers x-forwarded-for when building the tracker', async () => {
    await expect((guard as any).getTracker({
      headers: { 'x-forwarded-for': '10.0.0.1, 10.0.0.2' },
      ip: '127.0.0.1',
    })).resolves.toBe('10.0.0.1');
  });

  it('generates route-aware throttle keys', () => {
    const key = (guard as any).generateKey(
      {
        switchToHttp: () => ({
          getRequest: () => ({
            method: 'POST',
            path: '/articles',
            route: { path: '/articles' },
          }),
        }),
      },
      '10.0.0.1',
      'default',
    );

    expect(key).toBe('default:10.0.0.1:POST:/articles');
  });
});
