/**
 * @fileoverview NestGeek codebase-wide JSDoc reference (modules, SDK generation, security flow)
 *
 * ## 1) Codebase map
 *
 * - `src/main.ts`: app bootstrap (Helmet, CORS, Swagger, global pipes/interceptors/filters)
 * - `src/app.module.ts`: root module wiring (Config, Cache, Security, Auth, Users, Articles, DB)
 * - `src/database/*`: Prisma connection lifecycle
 * - `src/auth/*`: register/login/profile, local strategy, JWE token issuing
 * - `src/users/*`: user CRUD logic with hashed password storage
 * - `src/articles/*`: article CRUD with ownership + cache-version invalidation
 * - `src/security/*`: JWE, fingerprinting, replay protection, tier guard, throttling helpers
 * - `src/cache/*`: Memcached + in-memory fallback cache service
 * - `src/common/*`: JSON:API response interceptor + HTTP exception filter
 * - `packages/cli/*`: Swagger/OpenAPI pull + API SDK generator CLI
 * - `packages/sdk/*`: frontend/backend helper SDK for fingerprint + replay headers
 *
 * ---
 *
 * ## 2) Security flow (request lifecycle)
 *
 * ### Login (`POST /auth/login`)
 * 1. `LocalAuthGuard` validates email/password against DB.
 * 2. `AuthService.login()` builds payload (`sub`, `tier`, `roles`, `scopes`, `fingerprint`, `exp`).
 * 3. `JweService.encrypt()` returns Compact JWE.
 * 4. Client stores token and uses `Authorization: Bearer <JWE>`.
 *
 * ### Authenticated read routes (`GET /auth/profile`, `GET /articles*`)
 * 1. `TieredSecurityGuard` decrypts bearer JWE.
 * 2. Guard checks expiry + trust tier + optional fingerprint binding.
 * 3. Controller/service returns JSON:API payload.
 *
 * ### Authenticated mutating routes (`POST/PATCH/DELETE /articles`)
 * 1. Same JWE/tier/fingerprint checks as read routes.
 * 2. `ReplayProtectionInterceptor` requires:
 *    - `X-Request-Nonce` (unique per request),
 *    - `X-Request-Timestamp` (unix ms, allowed skew window).
 * 3. `ReplayProtectionService` rejects replays and stale requests.
 * 4. `AppThrottlerGuard` can still reject abusive traffic (`429`).
 *
 * ---
 *
 * ## 3) Frontend SDK generation from Swagger/OpenAPI
 *
 * This repo now supports CLI-based API SDK generation for frontend teams.
 *
 * ### Pull the current OpenAPI document
 * - `npm run openapi:pull -- --url http://localhost:3001 --out ./openapi.json`
 *
 * ### Generate a typed API SDK (fetch client)
 * - `npm run openapi:sdk:generate`
 * - Output directory: `packages/api-sdk`
 *
 * ### One-shot pull + generate
 * - `npm run openapi:sdk`
 *
 * ### Direct CLI usage
 * - `node packages/cli/dist/index.js openapi pull --url http://localhost:3001 --out ./openapi.json`
 * - `node packages/cli/dist/index.js sdk generate --input ./openapi.json --output ./packages/api-sdk --client fetch`
 *
 * ---
 *
 * ## 4) Header contract for clients
 *
 * - Always send `Authorization: Bearer <JWE>` on protected routes.
 * - Send `X-Fingerprint` consistently if used at login.
 * - For write routes send:
 *   - `X-Request-Nonce` (new value every request),
 *   - `X-Request-Timestamp` (`Date.now()` in ms).
 *
 * Recommended helper: `src/security/sdk/security-sdk.ts`.
 *
 * ---
 *
 * ## 5) Operational verification checklist
 *
 * - Build: `npm run build`
 * - Unit tests: `npm test`
 * - Runtime smoke:
 *   1. register -> login -> profile
 *   2. create article (nonce/timestamp)
 *   3. update article (new nonce/timestamp)
 *   4. delete article (new nonce/timestamp)
 *   5. replay test (reuse nonce => `403`)
 *   6. throttle test (burst => `429`)
 *
 * @packageDocumentation
 */
export const DOCS_CODEBASE_ARCHITECTURE_AND_SECURITY_FLOW =
  'codebase-architecture-and-security-flow.guide' as const;

