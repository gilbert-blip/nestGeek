#!/usr/bin/env node
import * as fs from 'fs/promises';
import * as path from 'path';
import { generate } from 'openapi-typescript-codegen';

async function main() {
  const args = process.argv.slice(2);
  const [group, action] = args;
  if (group === 'openapi' && action === 'pull') {
    await pullOpenApi(args.slice(2));
    return;
  }
  if (group === 'sdk' && action === 'generate') {
    await generateSdk(args.slice(2));
    return;
  }

  console.error(`Usage:
  nestgeek-cli openapi pull --url <baseUrl> [--out <file>]
  nestgeek-cli sdk generate --input <openapi.json> [--output <dir>] [--client fetch|axios]
`);
  process.exit(1);
}

async function pullOpenApi(args: string[]) {
  let base = 'http://127.0.0.1:3000';
  let outFile = path.join(process.cwd(), 'openapi.json');

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--url' && args[i + 1]) {
      base = args[++i].replace(/\/$/, '');
    } else if (args[i] === '--out' && args[i + 1]) {
      outFile = path.resolve(args[++i]);
    }
  }

  const url = `${base}/api-json`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
    process.exit(1);
  }
  const json = await res.text();
  await fs.writeFile(outFile, json, 'utf8');
  console.log(`Wrote ${outFile}`);
}

async function generateSdk(args: string[]) {
  let input = path.resolve(process.cwd(), 'openapi.json');
  let output = path.resolve(process.cwd(), 'packages/api-sdk');
  let client: 'fetch' | 'axios' = 'fetch';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i + 1]) {
      input = path.resolve(args[++i]);
    } else if (args[i] === '--output' && args[i + 1]) {
      output = path.resolve(args[++i]);
    } else if (args[i] === '--client' && args[i + 1]) {
      const value = args[++i];
      if (value === 'fetch' || value === 'axios') {
        client = value;
      }
    }
  }

  await fs.access(input);
  await generate({
    input,
    output,
    httpClient: client,
    useOptions: true,
    useUnionTypes: false,
    exportCore: true,
    exportModels: true,
    exportSchemas: false,
    exportServices: true,
  });
  await writeApiEntrypoint(output);
  await writeSdkReadme(output);
  console.log(`Generated API SDK at ${output} (client=${client})`);
}

async function writeApiEntrypoint(outputDir: string) {
  const apiTs = `/**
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
  return \`\${Date.now()}-\${Math.random().toString(36).slice(2)}\`;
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
`;
  await fs.writeFile(path.join(outputDir, 'api.ts'), apiTs, 'utf8');
}

async function writeSdkReadme(outputDir: string) {
  const readme = `# NestGeek Frontend API SDK

Generated from Swagger/OpenAPI.

## Files

- \`api.ts\` - single-file entrypoint (recommended import path)
- \`services/*\` - generated API services
- \`models/*\` - generated request/response models
- \`core/*\` - transport/runtime helpers

## Quick start

\`\`\`ts
import { OpenAPI, AuthService, ArticlesService, createReplayHeaders } from './api';

OpenAPI.BASE = 'http://localhost:3001';
\`\`\`

## Login flow

\`\`\`ts
const login = await AuthService.authControllerLogin({
  requestBody: { email: 'user@example.com', password: 'secret123' },
  // Optional but recommended stable fingerprint:
  xFingerprint: 'frontend-device-1',
});

const token = login.data.access_token;
\`\`\`

## Set bearer token

\`\`\`ts
OpenAPI.TOKEN = token; // sends Authorization: Bearer <token>
\`\`\`

## Read calls (GET)

- If you used fingerprint at login, send the same value on subsequent calls:

\`\`\`ts
await ArticlesService.articlesControllerFindAll({
  published: true,
  xFingerprint: 'frontend-device-1',
});
\`\`\`

## Mutating calls (POST/PATCH/DELETE)

Replay protection requires both headers for each write request:

\`\`\`ts
const replay = createReplayHeaders(); // new nonce + timestamp

await ArticlesService.articlesControllerCreate({
  requestBody: { title: 'Hello', content: 'World', published: false },
  xFingerprint: 'frontend-device-1',
  xRequestNonce: replay['X-Request-Nonce'],
  xRequestTimestamp: replay['X-Request-Timestamp'],
});
\`\`\`

## Security header contract

- \`Authorization: Bearer <JWE>\` on protected endpoints
- \`X-Fingerprint\` optional at login, but must stay consistent if used
- \`X-Request-Nonce\` required for write endpoints
- \`X-Request-Timestamp\` required for write endpoints (unix ms)
`;
  await fs.writeFile(path.join(outputDir, 'README.md'), readme, 'utf8');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
