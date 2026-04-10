import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  data: T | T[];
  links?: {
    self?: string;
    first?: string;
    prev?: string;
    next?: string;
    last?: string;
  };
  included?: any[];
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

@Injectable()
export class JsonApiInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        // If data is already in JSON:API format, return as-is
        if (data && typeof data === 'object' && (data.data || data.links || data.included)) {
          return data;
        }

        // Handle pagination for array responses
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

        // Handle single resource responses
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
