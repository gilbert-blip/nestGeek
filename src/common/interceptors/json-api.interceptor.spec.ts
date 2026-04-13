import { of } from 'rxjs';
import { JsonApiInterceptor } from './json-api.interceptor';

describe('JsonApiInterceptor', () => {
  let interceptor: JsonApiInterceptor<any>;

  beforeEach(() => {
    interceptor = new JsonApiInterceptor();
  });

  it('wraps single resources in a JSON:API envelope', (done) => {
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          protocol: 'http',
          get: () => 'localhost:3000',
          path: '/profile',
        }),
        getResponse: () => ({}),
      }),
    } as any;

    interceptor.intercept(context, { handle: () => of({ id: 'user-1' }) } as any).subscribe((value) => {
      expect(value).toEqual({
        data: { id: 'user-1' },
        links: {
          self: 'http://localhost:3000/profile',
        },
      });
      done();
    });
  });

  it('preserves already formatted JSON:API responses', (done) => {
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ protocol: 'http', get: () => 'localhost:3000', path: '/articles' }),
        getResponse: () => ({}),
      }),
    } as any;
    const payload = { data: [{ id: 'article-1' }] };

    interceptor.intercept(context, { handle: () => of(payload) } as any).subscribe((value) => {
      expect(value).toBe(payload);
      done();
    });
  });
});
