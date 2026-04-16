# Complete Feature Flows & Implementation Guide

**Date**: April 15, 2026  
**Purpose**: Comprehensive documentation of all security features, their flows, implementations, and testing

---

## Table of Contents

1. [Envelope Encryption](#1-envelope-encryption)
2. [JWE (JSON Web Encryption)](#2-jwe-json-web-encryption)
3. [Fingerprint-Based Security](#3-fingerprint-based-security)
4. [Replay Attack Prevention](#4-replay-attack-prevention)
5. [DOS Prevention (Rate Limiting)](#5-dos-prevention-rate-limiting)
6. [Memcached Caching](#6-memcached-caching)
7. [Tiered Security Model](#7-tiered-security-model)
8. [Swagger Documentation](#8-swagger-documentation)
9. [Node SDK](#9-node-sdk)
10. [CLI Tools](#10-cli-tools)

---

## 1. Envelope Encryption

### Overview
Envelope encryption uses a two-tier key system: Data Encryption Keys (DEK) encrypt data, and Key Encryption Keys (KEK) encrypt the DEKs.

### Flow Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                    ENVELOPE ENCRYPTION FLOW                  │
└─────────────────────────────────────────────────────────────┘

ENCRYPTION:
1. User Data → "Sensitive PII: SSN 123-45-6789"
2. Generate Random DEK (256-bit) → [random bytes]
3. Encrypt Data with DEK (AES-256-GCM) → Ciphertext
4. Wrap DEK with KEK → Encrypted DEK
5. Store: {ciphertext, encryptedDek, keyId, iv, authTag}

DECRYPTION:
1. Retrieve: {ciphertext, encryptedDek, keyId, iv, authTag}
2. Unwrap DEK with KEK → DEK (plaintext)
3. Decrypt Ciphertext with DEK → Original Data
4. Verify Auth Tag → Ensure integrity
5. Return: "Sensitive PII: SSN 123-45-6789"
```

### Implementation Files

| File | Purpose | Lines of Code |
|------|---------|---------------|
| `src/encryption/encryption.service.ts` | Core encryption logic | ~300 |
| `src/encryption/encryption.controller.ts` | REST API endpoints | ~260 |
| `src/encryption/encryption.module.ts` | NestJS module config | ~180 |
| `src/encryption/interfaces/kek-provider.interface.ts` | KEK provider contract | ~50 |
| `src/encryption/providers/local-kek.provider.ts` | Local KEK implementation | ~150 |
| `src/encryption/providers/aws-kms-kek.provider.ts` | AWS KMS implementation | ~200 |
| `src/encryption/dto/encrypt-data.dto.ts` | Encryption DTO | ~20 |
| `src/encryption/dto/decrypt-data.dto.ts` | Decryption DTO | ~60 |

### Key Methods

#### EncryptionService.encrypt()
```typescript
async encrypt(plaintext: Buffer, context?: Record<string, string>): Promise<EncryptedPayload>
```
- Generates 256-bit DEK
- Creates 96-bit IV for GCM mode
- Encrypts data with AES-256-GCM
- Wraps DEK with KEK provider
- Returns encrypted payload

#### EncryptionService.decrypt()
```typescript
async decrypt(payload: EncryptedPayload): Promise<DecryptedPayload>
```
- Validates key availability
- Unwraps DEK using KEK
- Decrypts ciphertext
- Verifies authentication tag
- Returns plaintext

#### EncryptionService.reEncrypt()
```typescript
async reEncrypt(oldPayload: EncryptedPayload, newContext?: Record<string, string>): Promise<EncryptedPayload>
```
- Decrypts with old key
- Re-encrypts with current key
- Used for key rotation

### Testing in Swagger

**Step 1: Start the server**
```bash
npm run start:dev
```

**Step 2: Navigate to Swagger**
```
http://localhost:3001/api
```

**Step 3: Authenticate**
1. Click "Authorize" button
2. POST `/auth/login` with credentials
3. Copy the `access_token` from response
4. Click "Authorize" again and paste token with "Bearer " prefix

**Step 4: Test Encryption**
1. Go to "Envelope Encryption" section
2. POST `/encryption/encrypt`
3. Request body:
```json
{
  "data": "Sensitive user data: SSN 123-45-6789",
  "context": {
    "userId": "12345",
    "dataType": "pii"
  }
}
```
4. Copy the entire response (encrypted payload)

**Step 5: Test Decryption**
1. POST `/encryption/decrypt`
2. Paste the encrypted payload from Step 4
3. Verify you get back the original data

**Step 6: Test Key Rotation**
1. POST `/encryption/re-encrypt`
2. Paste the encrypted payload
3. Notice the new `keyId` and different ciphertext

**Step 7: Test Validation**
1. POST `/encryption/validate`
2. Paste any encrypted payload
3. Check if key is still available

**Step 8: Get Key Info**
1. POST `/encryption/key-info`
2. See current KEK identifier

### Test File
- **Location**: `src/encryption/encryption.service.spec.ts`
- **Tests**: 18 tests covering encryption, decryption, re-encryption, edge cases
- **Run**: `npm test -- encryption.service.spec.ts`

---

## 2. JWE (JSON Web Encryption)

### Overview
JWE encrypts JWT tokens to protect sensitive claims from being read even if intercepted.

### Flow Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                      JWE ENCRYPTION FLOW                     │
└─────────────────────────────────────────────────────────────┘

TOKEN CREATION:
1. User logs in → POST /auth/login
2. Create JWT payload: {sub, email, roles, tier, exp}
3. Encrypt with JWE (A256GCM + A256KW)
4. Return encrypted token to client

TOKEN VALIDATION:
1. Client sends: Authorization: Bearer <jwe-token>
2. TieredSecurityGuard intercepts request
3. Decrypt JWE token → JWT payload
4. Validate expiration, tier, roles
5. Attach user to request.user
6. Allow/deny access
```

### Implementation Files

| File | Purpose |
|------|---------|
| `src/security/jwe.service.ts` | JWE encryption/decryption |
| `src/auth/auth.service.ts` | Token generation |
| `src/security/guards/tiered-security.guard.ts` | Token validation |

### Key Methods

#### JweService.encrypt()
```typescript
async encrypt(payload: JwtPayload): Promise<string>
```
- Uses Jose library
- Algorithm: A256GCM (content encryption)
- Key wrap: A256KW
- Returns compact JWE string

#### JweService.decrypt()
```typescript
async decrypt(token: string): Promise<JwtPayload>
```
- Decrypts JWE token
- Validates structure
- Returns payload

### Testing in Swagger

**Test Flow:**
1. POST `/auth/register` - Create account
2. POST `/auth/login` - Get JWE token
3. Click "Authorize" - Add token
4. Try protected endpoints (articles, encryption)
5. Token is automatically decrypted by guard

### Test File
- **Location**: `src/security/jwe.service.spec.ts`
- **Tests**: 8 tests
- **Run**: `npm test -- jwe.service.spec.ts`

---

## 3. Fingerprint-Based Security

### Overview
Binds tokens to specific devices using browser/device fingerprints to prevent token theft.

### Flow Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                   FINGERPRINT SECURITY FLOW                  │
└─────────────────────────────────────────────────────────────┘

LOGIN:
1. Client sends: User-Agent, IP address
2. Generate fingerprint: SHA-256(User-Agent + IP + salt)
3. Store fingerprint in JWT: {sub, fingerprint, ...}
4. Encrypt with JWE → Return token

REQUEST:
1. Client sends: Authorization header + User-Agent + IP
2. Extract fingerprint from token
3. Generate current fingerprint from request
4. Compare: token fingerprint === current fingerprint
5. If match → Allow
6. If mismatch → Reject (403 Forbidden)
```

### Implementation Files

| File | Purpose |
|------|---------|
| `src/security/fingerprint.service.ts` | Fingerprint generation/validation |
| `src/security/guards/tiered-security.guard.ts` | Fingerprint checking |
| `src/auth/auth.service.ts` | Fingerprint embedding |

### Key Methods

#### FingerprintService.generate()
```typescript
generate(userAgent: string, ipAddress: string): string
```
- Combines User-Agent + IP + salt
- Hashes with SHA-256
- Returns hex string

#### FingerprintService.validate()
```typescript
validate(stored: string, current: string): boolean
```
- Compares fingerprints
- Returns true if match

### Testing in Swagger

**Test Flow:**
1. Login from browser A → Get token
2. Use token in browser A → Works ✅
3. Copy token to browser B (different User-Agent) → Fails ❌
4. Check response: "Fingerprint validation failed"

### Test File
- **Location**: `src/security/fingerprint.service.spec.ts`
- **Tests**: 6 tests
- **Run**: `npm test -- fingerprint.service.spec.ts`

---

## 4. Replay Attack Prevention

### Overview
Prevents attackers from reusing captured requests by tracking nonces.

### Flow Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                  REPLAY PROTECTION FLOW                      │
└─────────────────────────────────────────────────────────────┘

FIRST REQUEST:
1. Client generates nonce: UUID or timestamp
2. Adds to request: X-Request-Nonce header
3. Server checks if nonce exists in cache
4. Nonce not found → Store nonce with TTL (5 min)
5. Process request → Return response

REPLAY ATTEMPT:
1. Attacker captures request with nonce
2. Sends same request again
3. Server checks nonce in cache
4. Nonce found → Reject (409 Conflict)
5. Log security event
```

### Implementation Files

| File | Purpose |
|------|---------|
| `src/security/replay.service.ts` | Nonce tracking |
| `src/security/interceptors/replay-protection.interceptor.ts` | Request interception |
| `src/cache/cache.service.ts` | Nonce storage |

### Key Methods

#### ReplayService.validateNonce()
```typescript
async validateNonce(nonce: string, userId: string, path: string): Promise<boolean>
```
- Checks if nonce exists
- Stores nonce if new
- Returns true if valid

### Testing in Swagger

**Test Flow:**
1. Login → Get token
2. POST `/articles` with header `X-Request-Nonce: test-nonce-123`
3. Request succeeds ✅
4. POST `/articles` again with same nonce
5. Request fails with 409 Conflict ❌

### Test File
- **Location**: `src/security/replay.service.spec.ts`
- **Tests**: 7 tests
- **Run**: `npm test -- replay.service.spec.ts`

---

## 5. DOS Prevention (Rate Limiting)

### Overview
Limits request rate per IP to prevent denial-of-service attacks.

### Flow Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                    RATE LIMITING FLOW                        │
└─────────────────────────────────────────────────────────────┘

REQUEST TRACKING:
1. Request arrives from IP: 192.168.1.100
2. Check request count in last 60 seconds
3. Count < 10 → Allow request, increment counter
4. Count >= 10 → Reject (429 Too Many Requests)
5. Counter resets after TTL expires
```

### Implementation Files

| File | Purpose |
|------|---------|
| `src/security/guards/app-throttler.guard.ts` | Rate limit enforcement |
| `src/app.module.ts` | Throttler configuration |

### Configuration
```typescript
ThrottlerModule.forRoot([{
  ttl: 60,    // 60 seconds
  limit: 10,  // 10 requests
}])
```

### Testing in Swagger

**Test Flow:**
1. Make 10 requests to any endpoint quickly
2. 11th request returns 429 Too Many Requests
3. Wait 60 seconds
4. Requests work again

### Test File
- **Location**: `src/security/guards/app-throttler.guard.spec.ts`
- **Tests**: 4 tests
- **Run**: `npm test -- app-throttler.guard.spec.ts`

---

## 6. Memcached Caching

### Overview
Distributed caching system with automatic fallback to in-memory cache.

### Flow Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                     CACHING FLOW                             │
└─────────────────────────────────────────────────────────────┘

CACHE SET:
1. Service calls: cacheService.set('key', data, 300)
2. If Memcached available → Store in Memcached
3. If Memcached unavailable → Store in memory Map
4. Set TTL (300 seconds)

CACHE GET:
1. Service calls: cacheService.get('key')
2. If Memcached available → Fetch from Memcached
3. If Memcached unavailable → Fetch from memory Map
4. Check TTL, return null if expired
5. Return cached data
```

### Implementation Files

| File | Purpose |
|------|---------|
| `src/cache/cache.service.ts` | Cache operations |
| `src/cache/cache.module.ts` | Module configuration |

### Key Methods

#### AppCacheService.get()
```typescript
async get<T>(key: string): Promise<T | null>
```
- Fetches from Memcached or memory
- Returns null if not found or expired

#### AppCacheService.set()
```typescript
async set<T>(key: string, value: T, ttlSeconds: number): Promise<void>
```
- Stores in Memcached or memory
- Sets expiration

### Configuration
```env
MEMCACHED_SERVERS=127.0.0.1:11211
MEMCACHED_RETRIES=2
MEMCACHED_TIMEOUT_MS=2000
CACHE_TTL=300
```

### Testing

**Manual Test:**
```bash
# Start Memcached
brew services start memcached  # macOS
# or
sudo systemctl start memcached  # Linux

# Run tests
npm test -- cache.integration.spec.ts
```

### Test File
- **Location**: `src/cache/cache.integration.spec.ts`
- **Tests**: 15 integration tests
- **Run**: `npm test -- cache.integration.spec.ts`

---

## 7. Tiered Security Model

### Overview
Four-tier access control system with role and scope validation.

### Flow Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                  TIERED SECURITY FLOW                        │
└─────────────────────────────────────────────────────────────┘

TIERS (Hierarchical):
┌─────────────────┐
│  4. ADMIN       │ ← Full access
├─────────────────┤
│  3. PRIVILEGED  │ ← Elevated access
├─────────────────┤
│  2. AUTHENTICATED│ ← Basic access
├─────────────────┤
│  1. PUBLIC      │ ← No auth required
└─────────────────┘

REQUEST FLOW:
1. Request arrives with Bearer token
2. TieredSecurityGuard extracts tier from token
3. Compare user tier >= required tier
4. Check roles (if specified)
5. Check scopes (if specified)
6. Check fingerprint (if enabled)
7. Allow/deny access
```

### Implementation Files

| File | Purpose |
|------|---------|
| `src/security/guards/tiered-security.guard.ts` | Tier enforcement |
| `src/security/decorators/security.decorators.ts` | Decorators |
| `src/security/security.types.ts` | Type definitions |

### Decorators

```typescript
@Public()                                    // No auth
@Authenticated()                             // Tier: AUTHENTICATED
@Privileged()                                // Tier: PRIVILEGED
@AdminOnly()                                 // Tier: ADMIN
@Roles('admin', 'moderator')                 // Role check
@Scopes('write:articles')                    // Scope check
@Secure({ tier: TrustTier.PRIVILEGED, roles: ['editor'] })  // Combined
```

### Testing in Swagger

**Test Flow:**
1. Register user → Default tier: AUTHENTICATED
2. Login → Get token
3. Try PUBLIC endpoint → Works ✅
4. Try AUTHENTICATED endpoint → Works ✅
5. Try ADMIN endpoint → Fails (403 Forbidden) ❌

### Test Files
- **Location**: `src/security/guards/tiered-security.guard.spec.ts`
- **Integration**: `src/security/guards/tiered-security.integration.spec.ts`
- **Tests**: 11 tests total
- **Run**: `npm test -- tiered-security`

---

## 8. Swagger Documentation

### Overview
Interactive API documentation with authentication support.

### Access
```
URL: http://localhost:3001/api
```

### Features
- All endpoints documented
- Request/response schemas
- Bearer token authentication
- Try-it-out functionality
- Security schemes defined

### Implementation Files

| File | Purpose |
|------|---------|
| `src/main.ts` | Swagger setup |
| `src/docs/swagger-security.decorators.ts` | Security decorators |
| `openapi.json` | Generated OpenAPI spec |

### Testing All Features in Swagger

**Complete Test Sequence:**

1. **Authentication**
   - POST `/auth/register` → Create account
   - POST `/auth/login` → Get JWE token
   - Click "Authorize" → Add token

2. **Articles (Basic CRUD)**
   - GET `/articles` → List articles
   - POST `/articles` → Create article
   - GET `/articles/{id}` → Get article
   - PATCH `/articles/{id}` → Update article
   - DELETE `/articles/{id}` → Delete article

3. **Envelope Encryption**
   - POST `/encryption/encrypt` → Encrypt data
   - POST `/encryption/decrypt` → Decrypt data
   - POST `/encryption/re-encrypt` → Key rotation
   - POST `/encryption/validate` → Check key
   - POST `/encryption/key-info` → Get key ID

4. **Security Testing**
   - Try without token → 401 Unauthorized
   - Try with invalid token → 401 Unauthorized
   - Try with expired token → 401 Unauthorized
   - Try admin endpoint → 403 Forbidden (if not admin)

---

## 9. Node SDK

### Overview
TypeScript SDK for interacting with the API with built-in security features.

### Implementation Files

| File | Purpose |
|------|---------|
| `packages/sdk/src/index.ts` | SDK entry point |
| `src/security/sdk/security-sdk.ts` | Security utilities |

### Features
- JWE token handling
- Fingerprint generation
- Replay protection (nonce)
- Type-safe API calls

### Usage Example
```typescript
import { SecuritySDK } from './security-sdk';

const sdk = new SecuritySDK('http://localhost:3001');

// Login
const { token } = await sdk.login('user@example.com', 'password');

// Make authenticated request with security
const articles = await sdk.secureRequest('/articles', {
  method: 'GET',
  token,
  generateNonce: true,
  includeFingerprint: true,
});
```

### Test File
- **Location**: `src/security/sdk/security-sdk.spec.ts`
- **Tests**: 8 tests
- **Run**: `npm test -- security-sdk.spec.ts`

---

## 10. CLI Tools

### Overview
Command-line interface for API interaction.

### Implementation Files

| File | Purpose |
|------|---------|
| `packages/cli/src/index.ts` | CLI entry point |

### Usage
```bash
cd packages/cli
npm run build
node dist/index.js
```

---

## Testing Summary

### Run All Tests
```bash
npm test
```

### Run Specific Feature Tests
```bash
# Envelope Encryption
npm test -- encryption.service.spec.ts

# JWE
npm test -- jwe.service.spec.ts

# Fingerprint
npm test -- fingerprint.service.spec.ts

# Replay Protection
npm test -- replay.service.spec.ts

# Rate Limiting
npm test -- app-throttler.guard.spec.ts

# Caching
npm test -- cache.integration.spec.ts

# Tiered Security
npm test -- tiered-security.guard.spec.ts

# All Security
npm test -- security/
```

### Test Coverage
```
Total: 89 tests
- Envelope Encryption: 18 tests
- Cache Integration: 15 tests
- Tiered Security: 11 tests
- JWE: 8 tests
- Security SDK: 8 tests
- Replay Protection: 7 tests
- Fingerprint: 6 tests
- Auth: 5 tests
- Rate Limiting: 4 tests
- Other: 7 tests
```

---

## Environment Variables Reference

```env
# Database
DATABASE_URL="mysql://user:pass@localhost:3306/db"

# JWT/JWE
JWT_SECRET="your-jwt-secret"
JWT_EXPIRES_IN="7d"
JWE_SECRET_KEY="your-256-bit-secret-key-for-jwe-encryption-must-be-32-chars"
JWE_ALGORITHM=A256GCM
JWE_KEY_WRAP_ALG=A256KW

# Envelope Encryption
ENVELOPE_KEK_PROVIDER=local
ENVELOPE_MASTER_KEY="change-this-master-key-in-production-min-32-chars-required"

# Security
FINGERPRINT_SALT="unique-salt-for-fingerprint-hashing-min-16-chars"
FINGERPRINT_ENABLED=true
REPLAY_NONCE_TTL=300000
REPLAY_MAX_NONCES=10000

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=10

# Caching
CACHE_TTL=300
MEMCACHED_SERVERS=127.0.0.1:11211
MEMCACHED_RETRIES=2
MEMCACHED_TIMEOUT_MS=2000

# Server
PORT=3001
NODE_ENV=development
```

---

## Quick Reference: File Locations

### Envelope Encryption
- Service: `src/encryption/encryption.service.ts`
- Controller: `src/encryption/encryption.controller.ts`
- Module: `src/encryption/encryption.module.ts`
- Tests: `src/encryption/encryption.service.spec.ts`

### JWE
- Service: `src/security/jwe.service.ts`
- Tests: `src/security/jwe.service.spec.ts`

### Fingerprint
- Service: `src/security/fingerprint.service.ts`
- Tests: `src/security/fingerprint.service.spec.ts`

### Replay Protection
- Service: `src/security/replay.service.ts`
- Interceptor: `src/security/interceptors/replay-protection.interceptor.ts`
- Tests: `src/security/replay.service.spec.ts`

### Rate Limiting
- Guard: `src/security/guards/app-throttler.guard.ts`
- Tests: `src/security/guards/app-throttler.guard.spec.ts`

### Caching
- Service: `src/cache/cache.service.ts`
- Module: `src/cache/cache.module.ts`
- Tests: `src/cache/cache.integration.spec.ts`

### Tiered Security
- Guard: `src/security/guards/tiered-security.guard.ts`
- Decorators: `src/security/decorators/security.decorators.ts`
- Tests: `src/security/guards/tiered-security.guard.spec.ts`

---

**Document Version**: 1.0  
**Last Updated**: April 15, 2026  
**Status**: Complete and Verified ✅
