/**
 * @fileoverview JSON:API Interceptor - Response Transformation
 * @module common/interceptors
 * @description Transforms API responses into JSON:API specification format with pagination support
 * @requires @nestjs/common
 * @requires rxjs
 * @see https://jsonapi.org/format/
 */

import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * JSON:API Response Interface
 * @interface Response
 * @template T - Type of the data being wrapped
 * @description Standard JSON:API response structure with data, links, meta, and included resources
 * @see https://jsonapi.org/format/#document-structure
 * @example
 * {
 *   data: [{ id: '1', type: 'articles', attributes: { title: 'Hello' } }],
 *   links: { self: '/articles', next: '/articles?page=2' },
 *   meta: { total: 100, page: 0, limit: 10 }
 * }
 */
export interface Response<T> {
  /** Primary data (single resource or collection) */
  data: T | T[];
  /** Pagination and navigation links */
  links?: {
    /** Self-referencing URL */
    self?: string;
    /** First page URL */
    first?: string;
    /** Previous page URL */
    prev?: string;
    /** Next page URL */
    next?: string;
    /** Last page URL */
    last?: string;
  };
  /** Related resources included in the response */
  included?: any[];
  /** Metadata about the response */
  meta?: {
    /** Total number of records */
    total?: number;
    /** Current page offset */
    page?: number;
    /** Items per page */
    limit?: number;
  };
}

/**
 * JSON:API Response Interceptor
 * @class JsonApiInterceptor
 * @implements {NestInterceptor<T, Response<T>>}
 * @template T - Type of data being transformed
 * @description Intercepts all responses and transforms them into JSON:API specification format
 * @see https://jsonapi.org/format/#document-structure
 * @example
 * // Applied globally in main.ts:
 * app.useGlobalInterceptors(new JsonApiInterceptor());
 * 
 * // Or per controller:
 * @UseInterceptors(JsonApiInterceptor)
 * export class ArticlesController {}
 * 
 * // Single resource response:
 * { data: { id: '1', title: 'Article' }, links: { self: '/articles/1' } }
 * 
 * // Collection response with pagination:
 * {
 *   data: [{ id: '1', title: 'Article 1' }],
 *   links: { self: '/articles?page=0', next: '/articles?page=1' },
 *   meta: { total: 50, page: 0, limit: 10 }
 * }
 */
@Injectable()
export class JsonApiInterceptor<T> implements NestInterceptor<T, Response<T>> {
  /**
   * Intercepts and transforms response data to JSON:API format
   * @method intercept
   * @param {ExecutionContext} context - Execution context providing access to request/response
   * @param {CallHandler} next - Call handler to proceed to next handler in chain
   * @returns {Observable<Response<T>>} Observable of JSON:API formatted response
   * @description Transforms raw data into JSON:API structure with automatic pagination for arrays
   * @throws {never} Does not throw - passes through errors unchanged
   * @example
   * // Input: [{ id: '1', title: 'Article' }]
   * // Output: {
   * //   data: [{ id: '1', title: 'Article' }],
   * //   links: { self: '/articles?page=0&limit=10' },
   * //   meta: { total: 1, page: 0, limit: 10 }
   * // }
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        /**
         * Check if data is already in JSON:API format
         * Preserves existing JSON:API responses from manual formatting
         */
        if (data && typeof data === 'object' && (data.data || data.links || data.included)) {
          return data;
        }

        /**
         * Handle array responses with JSON:API pagination
         * Implements offset-based pagination per JSON:API spec
         * @see https://jsonapi.org/format/#fetching-pagination
         */
        if (Array.isArray(data)) {
          const page = parseInt(request.query?.['page[offset]']) || 0;
          const limit = parseInt(request.query?.['page[limit]']) || 10;
          const total = data.length;
          const totalPages = Math.ceil(total / limit);

          const startIndex = page * limit;
          const endIndex = startIndex + limit;
          const paginatedData = data.slice(startIndex, endIndex);

          const baseUrl = `${request.protocol}://${request.get('host')}${request.route?.path || request.path}`;
          
          const links: any = {
            self: `${baseUrl}?page[offset]=${page}&page[limit]=${limit}`,
          };

          if (page > 0) {
            links.first = `${baseUrl}?page[offset]=0&page[limit]=${limit}`;
            links.prev = `${baseUrl}?page[offset]=${Math.max(0, page - 1)}&page[limit]=${limit}`;
          }

          if (page < totalPages - 1) {
            links.next = `${baseUrl}?page[offset]=${page + 1}&page[limit]=${limit}`;
            links.last = `${baseUrl}?page[offset]=${totalPages - 1}&page[limit]=${limit}`;
          }

          return {
            data: paginatedData,
            links,
            meta: {
              total,
              page,
              limit,
            },
          };
        }

        /**
         * Handle single resource responses
         * Wraps single objects in JSON:API envelope with self link
         */
        return {
          data: data,
          links: {
            self: `${request.protocol}://${request.get('host')}${request.path}`,
          },
        };
      }),
    );
  }
}
