# NestGeek Frontend API SDK

Generated from Swagger/OpenAPI.

## Files

- `api.ts` - single-file entrypoint (recommended import path)
- `services/*` - generated API services
- `models/*` - generated request/response models
- `core/*` - transport/runtime helpers

## Quick start

```ts
import { OpenAPI, AuthService, ArticlesService, createReplayHeaders } from './api';

OpenAPI.BASE = 'http://localhost:3001';
```

## Login flow

```ts
const login = await AuthService.authControllerLogin({
  requestBody: { email: 'user@example.com', password: 'secret123' },
  // Optional but recommended stable fingerprint:
  xFingerprint: 'frontend-device-1',
});

const token = login.data.access_token;
```

## Set bearer token

```ts
OpenAPI.TOKEN = token; // sends Authorization: Bearer <token>
```

## Read calls (GET)

- If you used fingerprint at login, send the same value on subsequent calls:

```ts
await ArticlesService.articlesControllerFindAll({
  published: true,
  xFingerprint: 'frontend-device-1',
});
```

## Mutating calls (POST/PATCH/DELETE)

Replay protection requires both headers for each write request:

```ts
const replay = createReplayHeaders(); // new nonce + timestamp

await ArticlesService.articlesControllerCreate({
  requestBody: { title: 'Hello', content: 'World', published: false },
  xFingerprint: 'frontend-device-1',
  xRequestNonce: replay['X-Request-Nonce'],
  xRequestTimestamp: replay['X-Request-Timestamp'],
});
```

## Security header contract

- `Authorization: Bearer <JWE>` on protected endpoints
- `X-Fingerprint` optional at login, but must stay consistent if used
- `X-Request-Nonce` required for write endpoints
- `X-Request-Timestamp` required for write endpoints (unix ms)
