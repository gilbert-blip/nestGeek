import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    let errors = [];

    if (typeof exceptionResponse === 'string') {
      errors = [
        {
          status: status.toString(),
          title: exceptionResponse,
          detail: exceptionResponse,
        },
      ];
    } else if (Array.isArray((exceptionResponse as any).message)) {
      errors = (exceptionResponse as any).message.map((message: string) => ({
        status: status.toString(),
        title: 'Validation Error',
        detail: message,
      }));
    } else {
      errors = [
        {
          status: status.toString(),
          title: (exceptionResponse as any).error || 'Error',
          detail: (exceptionResponse as any).message || exception.message,
        },
      ];
    }

    const jsonApiResponse = {
      errors,
      meta: {
        timestamp: new Date().toISOString(),
        path: request.url,
      },
    };

    response.status(status).json(jsonApiResponse);
  }
}
