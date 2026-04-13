import { applyDecorators } from '@nestjs/common';
import { ApiHeader, ApiSecurity } from '@nestjs/swagger';

const READ: Record<string, string[]> = {
  'JWT-auth': [],
  fingerprint: [],
};

const MUTATING: Record<string, string[]> = {
  'JWT-auth': [],
  fingerprint: [],
  requestNonce: [],
  requestTimestamp: [],
};

/**
 * OpenAPI **AND** security for **read** routes: JWE bearer (`JWT-auth`) + header `X-Fingerprint`.
 */
export function ApiJweReadSecurity() {
  return applyDecorators(
    ApiSecurity(READ),
    ApiHeader({
      name: 'X-Fingerprint',
      description: 'Optional at login; if used, send the same value on every authenticated request.',
      required: false,
    }),
  );
}

/**
 * OpenAPI **AND** security for **mutating** routes: JWE + fingerprint + `X-Request-Nonce` + `X-Request-Timestamp`.
 */
export function ApiJweMutatingSecurity() {
  return applyDecorators(
    ApiSecurity(MUTATING),
    ApiHeader({
      name: 'X-Fingerprint',
      description: 'Must match login fingerprint when the JWE embeds a fingerprint.',
      required: false,
    }),
    ApiHeader({
      name: 'X-Request-Nonce',
      description: 'Unique UUID per request',
      required: true,
    }),
    ApiHeader({
      name: 'X-Request-Timestamp',
      description: 'Unix epoch milliseconds (within server replay skew window)',
      required: true,
    }),
  );
}
