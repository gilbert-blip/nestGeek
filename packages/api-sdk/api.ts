/**
 * Single-file frontend SDK entrypoint.
 * Re-exported from generated OpenAPI code for easy imports:
 *   import { OpenAPI, AuthService, ArticlesService } from './api';
 */

export { ApiError } from './core/ApiError';
export { CancelablePromise, CancelError } from './core/CancelablePromise';
export { OpenAPI } from './core/OpenAPI';
export type { OpenAPIConfig } from './core/OpenAPI';

export type { CreateArticleDto } from './models/CreateArticleDto';
export type { LoginDto } from './models/LoginDto';
export type { RegisterDto } from './models/RegisterDto';
export type { UpdateArticleDto } from './models/UpdateArticleDto';

export { ArticlesService } from './services/ArticlesService';
export { AuthService } from './services/AuthService';

/**
 * Helper for mutating requests protected by replay checks.
 * Use a fresh nonce and current timestamp for each POST/PATCH/DELETE call.
 */
function defaultNonce(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createReplayHeaders(
  nonce: string = defaultNonce(),
  timestampMs: number = Date.now(),
): { 'X-Request-Nonce': string; 'X-Request-Timestamp': string } {
  return {
    'X-Request-Nonce': nonce,
    'X-Request-Timestamp': String(timestampMs),
  };
}
