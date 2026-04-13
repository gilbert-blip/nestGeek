import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;

  beforeEach(() => {
    filter = new HttpExceptionFilter();
  });

  it('formats exceptions into JSON:API error responses', () => {
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ url: '/auth/login' }),
        getResponse: () => ({ status, json }),
      }),
    } as unknown as ArgumentsHost;

    filter.catch(new BadRequestException('Invalid input'), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({
      errors: [
        expect.objectContaining({
          status: '400',
        }),
      ],
      meta: expect.objectContaining({
        path: '/auth/login',
      }),
    }));
  });
});
