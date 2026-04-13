/**
 * @fileoverview HTTP Exception Filter - JSON:API Error Format
 * @module common/filters
 * @description Transforms HTTP exceptions into JSON:API compliant error responses
 * @requires @nestjs/common
 * @requires express
 */

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * JSON:API Error Object Interface
 * @interface JsonApiError
 */
interface JsonApiError {
  /** HTTP status code as string */
  status: string;
  /** Short, human-readable summary of the problem */
  title: string;
  /** Human-readable explanation specific to this occurrence */
  detail: string;
}

/**
 * JSON:API Error Response Interface
 * @interface JsonApiErrorResponse
 */
interface JsonApiErrorResponse {
  /** Array of error objects */
  errors: JsonApiError[];
  /** Non-standard meta-information */
  meta: {
    /** ISO 8601 timestamp of error occurrence */
    timestamp: string;
    /** Request URL path */
    path: string;
  };
}

/**
 * Exception Filter for HTTP errors - JSON:API compliant
 * @class HttpExceptionFilter
 * @implements {ExceptionFilter}
 * @description Catches all HttpException instances and formats them as JSON:API error responses
 * @see https://jsonapi.org/format/#errors
 * @example
 * // In main.ts:
 * app.useGlobalFilters(new HttpExceptionFilter());
 * 
 * // Or as decorator:
 * @UseFilters(HttpExceptionFilter)
 * async endpoint() { ... }
 */
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  /**
   * Catches and transforms HTTP exceptions
   * @method catch
   * @param {HttpException} exception - The caught HTTP exception
   * @param {ArgumentsHost} host - Provides access to execution context
   * @returns {void} Sends JSON:API formatted error response
   * @description Transforms various exception formats into consistent JSON:API error structure
   * @example
   * // String exception response:
   * throw new BadRequestException('Invalid input');
   * // Results in: { errors: [{ status: '400', title: 'Invalid input', detail: 'Invalid input' }] }
   * 
   * // Array validation errors:
   * throw new BadRequestException(['email must be valid', 'password is required']);
   * // Results in multiple error objects in errors array
   */
  catch(exception: HttpException, host: ArgumentsHost): void {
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
