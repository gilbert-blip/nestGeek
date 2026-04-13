/**
 * @fileoverview **Manual QA: Swagger UI, authorization, and module health**
 *
 * This file documents how to verify every security control and major Nest module.
 * It is not executed at runtime; read it in the IDE or via generated API docs.
 *
 * ---
 *
 * ## Prerequisites
 *
 * 1. **Environment** — `.env` must define at least:
 *    - `DATABASE_URL` (MySQL reachable)
 *    - `JWT_SECRET`, `JWT_EXPIRES_IN`
 *    - `JWE_SECRET_KEY` (string **≥ 32 characters**)
 *    - Optional: `MEMCACHED_SERVERS` (e.g. `127.0.0.1:11211`) for distributed cache; otherwise in-memory fallback logs a warning.
 *    - Optional: `REPLAY_PROTECTION_ENABLED=false` to skip replay checks (not recommended for prod).
 * 2. **Start API** — `npm run start:dev` (or `npm run build && npm run start:prod`).
 * 3. **Open Swagger** — `http://localhost:<PORT>/api` (default port from `PORT` or `3000`).
 *
 * ---
 *
 * ## Swagger “Authorize” schemes (must match server)
 *
 * | Scheme (Swagger name) | HTTP | Purpose |
 * |-----------------------|------|---------|
 * | `JWT-auth` | `Authorization: Bearer <token>` | **JWE** returned by `POST /auth/login` (not a legacy 3-part JWT). |
 * | `fingerprint` | Header `X-Fingerprint` | Stable client id string; if sent at login, same value must be sent on later requests so fingerprint binding passes. |
 * | `requestNonce` | Header `X-Request-Nonce` | Unique value per mutating request (UUID recommended). **Not** `X-Nonce`. |
 * | `requestTimestamp` | Header `X-Request-Timestamp` | Unix time **in milliseconds**; must be within server skew (`REPLAY_MAX_TIMESTAMP_SKEW_MS`, default 5 minutes). |
 *
 * ---
 *
 * ## Step-by-step: test all authorizations in Swagger
 *
 * ### Step A — Register (public)
 * 1. Open **auth → POST /auth/register**.
 * 2. Do **not** set Bearer yet.
 * 3. Optionally set **Authorize → fingerprint** to a string you will reuse (e.g. `my-device-qa-1`).
 * 4. Execute with a JSON body matching `RegisterDto`.
 * 5. Expect **201** and JSON:API `data` user (no password).
 *
 * ### Step B — Login (public + Local auth)
 * 1. **Authorize → fingerprint** — use the **same** value as you plan to use for all subsequent calls (or leave empty to let the server derive a fingerprint from headers).
 * 2. **POST /auth/login** with `LoginDto` email/password.
 * 3. Copy `access_token` from the response (this is the **JWE**).
 * 4. Click **Authorize**, paste into **JWT-auth** (Bearer value only, no `Bearer ` prefix in the value box if Swagger adds it automatically — follow UI hints).
 *
 * ### Step C — Profile (authenticated read)
 * 1. **Authorize** — ensure **JWT-auth** has the JWE; set **fingerprint** to the **same** header value you used at login (if you used one).
 * 2. **GET /auth/profile**.
 * 3. Expect **200** with your user. **401** means bad/expired JWE or wrong Bearer format.
 *
 * ### Step D — List / get articles (authenticated read)
 * 1. Keep Bearer + fingerprint as in Step C.
 * 2. **GET /articles** and **GET /articles/{id}**.
 * 3. **Replay headers are not required** on GET (interceptor skips).
 * 4. **401** — missing/invalid JWE. **403** — tier/fingerprint mismatch.
 *
 * ### Step E — Create article (authenticated + replay)
 * 1. **Authorize** — Bearer JWE + fingerprint (same as login).
 * 2. Set **requestNonce** to a new UUID (Swagger Authorize panel).
 * 3. Set **requestTimestamp** to **current epoch milliseconds** (e.g. from `Date.now()` in browser console).
 * 4. **POST /articles** with `CreateArticleDto`.
 * 5. Expect **201**. **400** — missing nonce/timestamp or bad timestamp. **403** — replay (reuse same nonce). **429** — throttle exceeded.
 *
 * ### Step F — Update / delete article (owner + replay)
 * 1. New **nonce** + fresh **timestamp** for **each** PATCH/DELETE (never reuse a nonce for the same user+path window).
 * 2. **PATCH /articles/{id}** / **DELETE /articles/{id}** as owner.
 * 3. **404** — not found or not owner. **403** — fingerprint mismatch vs token.
 *
 * ### Step G — Negative tests (recommended)
 * - Call **GET /auth/profile** with **wrong** Bearer → **401**.
 * - Call **POST /articles** with **missing** nonce headers → **400**.
 * - Call **POST /articles** with **same nonce twice** → second call **403** replay.
 * - Change **fingerprint** header to a different value than at login (when token stores fingerprint) → **403** on protected routes.
 * - Exceed rate limit (many rapid requests) → **429** from throttler.
 *
 * ---
 *
 * ## Module map (what “working without fail” means)
 *
 * | Module / area | Verify |
 * |---------------|--------|
 * | `ConfigModule` | App boots; env-driven TTL/throttle/JWE secret honored. |
 * | `DatabaseModule` + Prisma | Migrations applied; register/login hit DB without `P1000` errors. |
 * | `CacheModule` | Logs Memcached URL or in-memory fallback; article list caching works after creates. |
 * | `SecurityModule` | JWE encrypt/decrypt; tiered guard on protected routes; replay interceptor on mutating routes. |
 * | `AuthModule` | Register, login (JWE), profile. |
 * | `ArticlesModule` | CRUD with ownership + cache bump. |
 * | `ThrottlerModule` + `AppThrottlerGuard` | 429 under abuse. |
 * | `ReplayProtectionInterceptor` | 400/403 behavior in Step E/G. |
 * | `Helmet` + CORS | Responses include security headers; browser CORS as configured. |
 *
 * ---
 *
 * ## Automated checks
 *
 * - `npm test` — unit tests (JWE, guards, replay, services).
 * - `npm run build` — production compile (`*.spec.ts` excluded).
 *
 * @packageDocumentation
 */

/** Marker export so the file is a valid ES module for TypeScript. */
export const DOCS_SWAGGER_AUTHORIZATION_AND_MODULES = 'swagger-authorization-and-modules.guide' as const;
