# Security Architecture Overview
## NestGeek API - Complete Security Stack

**Date:** April 14, 2026  
**Status:** ✅ Production Ready

---

## 🏗️ Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT REQUEST                           │
│  (Browser, Mobile App, CLI, Server-to-Server)                   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SECURITY LAYER 1: DOS PREVENTION              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  AppThrottlerGuard (Rate Limiting)                        │  │
│  │  • Tracks by IP address                                   │  │
│  │  • 10 requests per 60 seconds (configurable)             │  │
│  │  • Per-route tracking                                     │  │
│  │  • Returns 429 if exceeded                                │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────┬────────────────────────────────────────┘
                         │ ✅ Rate limit OK
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              SECURITY LAYER 2: TIERED AUTHENTICATION             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  TieredSecurityGuard                                      │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  1. Check Tier Requirement                          │  │  │
│  │  │     • PUBLIC → Skip auth                            │  │  │
│  │  │     • AUTHENTICATED/PRIVILEGED/ADMIN → Continue     │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  2. Extract Bearer Token                            │  │  │
│  │  │     Authorization: Bearer <JWE-token>               │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  3. Decrypt JWE Token                               │  │  │
│  │  │     • Uses JweService                               │  │  │
│  │  │     • AES-256-GCM encryption                        │  │  │
│  │  │     • Extracts: user, tier, roles, scopes, fp      │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  4. Validate Token Expiration                       │  │  │
│  │  │     • Check exp claim                               │  │  │
│  │  │     • Reject if expired                             │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  5. Validate Fingerprint (if present)               │  │  │
│  │  │     • Compare token fingerprint with request        │  │  │
│  │  │     • Uses FingerprintService                       │  │  │
│  │  │     • 403 if mismatch                               │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  6. Validate Tier Hierarchy                         │  │  │
│  │  │     • User tier >= Required tier                    │  │  │
│  │  │     • ADMIN > PRIVILEGED > AUTHENTICATED > PUBLIC   │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  7. Validate Roles (if required)                    │  │  │
│  │  │     • User must have ANY of required roles          │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  8. Validate Scopes (if required)                   │  │  │
│  │  │     • User must have ALL required scopes            │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  9. Attach User to Request                          │  │  │
│  │  │     req.user = { userId, email, tier, roles, ... }  │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────┬────────────────────────────────────────┘
                         │ ✅ Authentication OK
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│            SECURITY LAYER 3: REPLAY PROTECTION                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  ReplayProtectionInterceptor                              │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  1. Check if Mutating Request                       │  │  │
│  │  │     • POST, PATCH, PUT, DELETE                      │  │  │
│  │  │     • GET requests skip this layer                  │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  2. Extract Replay Headers                          │  │  │
│  │  │     • X-Request-Nonce (UUID)                        │  │  │
│  │  │     • X-Request-Timestamp (Unix ms)                 │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  3. Validate Headers Present                        │  │  │
│  │  │     • 400 if missing                                │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  4. Validate Timestamp                              │  │  │
│  │  │     • Within 5 minutes of server time               │  │  │
│  │  │     • 400 if too old or too far in future           │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  5. Check Nonce Uniqueness                          │  │  │
│  │  │     • Uses ReplayProtectionService                  │  │  │
│  │  │     • Checks cache for nonce                        │  │  │
│  │  │     • 403 if nonce already used                     │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  6. Store Nonce                                     │  │  │
│  │  │     • Key: replay:nonce:user:path:nonce             │  │  │
│  │  │     • TTL: 5 minutes                                │  │  │
│  │  │     • Stored in Memcached/In-Memory                 │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────┬────────────────────────────────────────┘
                         │ ✅ Replay check OK
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    CONTROLLER / ROUTE HANDLER                    │
│  • Execute business logic                                        │
│  • Access req.user for authenticated user info                  │
│  • Perform database operations                                  │
│  • Return response                                               │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    JSON:API INTERCEPTOR                          │
│  • Transform response to JSON:API format                         │
│  • Add links, meta, included resources                           │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                         RESPONSE                                 │
│  • JSON:API formatted                                            │
│  • Security headers (Helmet)                                     │
│  • CORS headers                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔐 Security Features Breakdown

### 1. JWE Encryption (JSON Web Encryption)

**Purpose:** Encrypt JWT tokens to protect sensitive data

**Implementation:**
```typescript
// Login flow
const payload = {
  sub: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  tier: TrustTier.AUTHENTICATED,
  roles: ['user'],
  scopes: ['read:articles', 'write:articles'],
  fingerprint: clientFingerprint,  // Optional
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 604800  // 7 days
};

const jweToken = await jweService.encrypt(payload);
// Returns: eyJhbGciOiJBMjU2S1ciLCJlbmMiOiJBMjU2R0NNIiwidHlwIjoiSldFIn0...
```

**Security Benefits:**
- Token contents encrypted at rest and in transit
- Cannot be decoded without secret key
- Protects user data even if token intercepted
- 5-part format (vs 3-part JWT)

**Algorithm:** AES-256-GCM with A256KW key wrapping

---

### 2. Fingerprint-based Security

**Purpose:** Bind tokens to specific devices/clients

**How it works:**
```typescript
// At login
const fingerprint = fingerprintService.generate(req);
// Generates hash from: IP + User-Agent + Accept-Language + Device-ID

// Store in token
const payload = { ..., fingerprint: fingerprint.hash };

// On subsequent requests
const currentFingerprint = fingerprintService.resolveRequestFingerprint(req);
const isValid = fingerprintService.validate(
  tokenFingerprint,
  currentFingerprint
);
// Returns false if fingerprints don't match
```

**Security Benefits:**
- Prevents token theft/reuse from different devices
- Adds device-level authentication
- Optional but recommended for high-security scenarios

**Components:**
- IP address
- User-Agent
- Accept-Language
- Custom device ID (optional)
- SHA-256 hash with salt

---

### 3. Replay Attack Prevention

**Purpose:** Prevent reuse of request signatures

**Flow:**
```
Client                          Server
  │                               │
  │  1. Generate nonce (UUID)     │
  │  2. Get timestamp (Date.now())│
  │                               │
  │  POST /articles               │
  │  X-Request-Nonce: abc-123     │
  │  X-Request-Timestamp: 1234567 │
  ├──────────────────────────────>│
  │                               │
  │                               │  3. Validate timestamp
  │                               │     (within 5 min window)
  │                               │
  │                               │  4. Check nonce in cache
  │                               │     (not used before)
  │                               │
  │                               │  5. Store nonce with TTL
  │                               │     Key: replay:nonce:...
  │                               │     TTL: 5 minutes
  │                               │
  │  201 Created                  │
  │<──────────────────────────────┤
  │                               │
  │  POST /articles (REUSE NONCE) │
  │  X-Request-Nonce: abc-123     │
  │  X-Request-Timestamp: 1234567 │
  ├──────────────────────────────>│
  │                               │
  │                               │  6. Check nonce in cache
  │                               │     (FOUND - already used!)
  │                               │
  │  403 Forbidden                │
  │  "Replay attack detected"     │
  │<──────────────────────────────┤
```

**Security Benefits:**
- Prevents replay attacks
- Protects against man-in-the-middle
- Time-bound requests (5-minute window)
- Per-user + per-path nonce tracking

**Storage:** Memcached or in-memory cache

---

### 4. DOS Attack Prevention (Rate Limiting)

**Purpose:** Prevent abuse and resource exhaustion

**Configuration:**
```env
THROTTLE_TTL=60        # Time window in seconds
THROTTLE_LIMIT=10      # Max requests per window
```

**How it works:**
```
Request 1  → Counter: 1/10  → ✅ Allow
Request 2  → Counter: 2/10  → ✅ Allow
...
Request 10 → Counter: 10/10 → ✅ Allow
Request 11 → Counter: 11/10 → ❌ 429 Too Many Requests

[Wait 60 seconds]

Request 12 → Counter: 1/10  → ✅ Allow (reset)
```

**Tracking:**
- By IP address (supports X-Forwarded-For)
- Per-route: `throttle:IP:METHOD:PATH`
- Sliding window algorithm

**Security Benefits:**
- Prevents brute force attacks
- Protects against DOS/DDOS
- Resource protection
- Fair usage enforcement

---

### 5. Tiered Security Model

**Purpose:** Hierarchical access control

**Tier Hierarchy:**
```
┌─────────────────────────────────────┐
│  ADMIN (Level 3)                    │  ← Full access
│  • Can access all lower tiers       │
│  • Admin operations                 │
└─────────────────────────────────────┘
              ▲
              │
┌─────────────────────────────────────┐
│  PRIVILEGED (Level 2)               │  ← Elevated access
│  • Can access AUTHENTICATED + PUBLIC│
│  • Moderator operations             │
└─────────────────────────────────────┘
              ▲
              │
┌─────────────────────────────────────┐
│  AUTHENTICATED (Level 1)            │  ← Basic auth
│  • Can access PUBLIC                │
│  • Standard user operations         │
└─────────────────────────────────────┘
              ▲
              │
┌─────────────────────────────────────┐
│  PUBLIC (Level 0)                   │  ← No auth
│  • No authentication required       │
│  • Login, register, public content  │
└─────────────────────────────────────┘
```

**Usage Examples:**
```typescript
// Public endpoint
@Controller('auth')
@Public()
export class AuthController {
  @Post('register')  // Anyone can register
  register() {}
}

// Authenticated endpoint
@Controller('articles')
@Authenticated()
export class ArticlesController {
  @Get()  // Requires valid token
  findAll() {}
}

// Admin endpoint
@Controller('admin')
@AdminOnly()
export class AdminController {
  @Get('users')  // Requires ADMIN tier
  getAllUsers() {}
}

// Custom combination
@Secure({
  tier: TrustTier.PRIVILEGED,
  roles: ['moderator', 'editor'],
  scopes: ['write:all', 'delete:all']
})
@Delete('articles/:id')
moderateDelete() {}
```

**Security Benefits:**
- Fine-grained access control
- Role-based permissions
- Scope-based permissions
- Hierarchical inheritance

---

### 6. Memcached Caching

**Purpose:** Distributed caching for performance and security

**Architecture:**
```
┌──────────────────────────────────────────────────────────┐
│                    Application Layer                      │
│  ┌────────────────────────────────────────────────────┐  │
│  │  AppCacheService                                    │  │
│  │  • Unified interface                                │  │
│  │  • Automatic fallback                               │  │
│  └────────────┬───────────────────────────┬────────────┘  │
└───────────────┼───────────────────────────┼───────────────┘
                │                           │
    ┌───────────▼──────────┐    ┌──────────▼──────────┐
    │  Memcached Client    │    │  In-Memory Store    │
    │  (if configured)     │    │  (fallback)         │
    └───────────┬──────────┘    └─────────────────────┘
                │
    ┌───────────▼──────────┐
    │  Memcached Server    │
    │  127.0.0.1:11211     │
    └──────────────────────┘
```

**Cache Keys:**
```
replay:nonce:<user-id>:<path>:<nonce>     → Replay protection
articles:list:<page>:<limit>:<published>  → Article listings
user:profile:<user-id>                    → User profiles
session:<session-id>                      → Session data
```

**Security Benefits:**
- Fast nonce lookup for replay protection
- Distributed session management
- Automatic TTL expiration
- Graceful fallback if unavailable

---

## 🔄 Request Flow Examples

### Example 1: Public Registration (No Auth)

```
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe"
}

Flow:
1. AppThrottlerGuard → ✅ Rate limit OK
2. TieredSecurityGuard → ✅ PUBLIC tier (skip auth)
3. ReplayProtectionInterceptor → ⏭️ Skip (GET request)
4. AuthController.register() → Create user
5. Response: 201 Created
```

---

### Example 2: Login with Fingerprint

```
POST /auth/login
Content-Type: application/json
X-Fingerprint: my-laptop-123

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

Flow:
1. AppThrottlerGuard → ✅ Rate limit OK
2. TieredSecurityGuard → ✅ PUBLIC tier (skip auth)
3. ReplayProtectionInterceptor → ⏭️ Skip (no auth yet)
4. AuthController.login()
   a. Validate credentials
   b. Generate fingerprint hash
   c. Create JWE payload with fingerprint
   d. Encrypt payload → JWE token
5. Response: 200 OK
   {
     "access_token": "eyJhbGci...",
     "user": { ... }
   }
```

---

### Example 3: Authenticated Read (GET)

```
GET /articles
Authorization: Bearer eyJhbGci...
X-Fingerprint: my-laptop-123

Flow:
1. AppThrottlerGuard → ✅ Rate limit OK
2. TieredSecurityGuard
   a. Check tier → AUTHENTICATED required
   b. Extract Bearer token
   c. Decrypt JWE → payload
   d. Validate expiration → ✅ Not expired
   e. Validate fingerprint → ✅ Matches
   f. Validate tier → ✅ AUTHENTICATED >= AUTHENTICATED
   g. Attach user to request
3. ReplayProtectionInterceptor → ⏭️ Skip (GET request)
4. ArticlesController.findAll()
   a. Check cache for articles
   b. If miss, query database
   c. Store in cache
5. Response: 200 OK with articles
```

---

### Example 4: Authenticated Write (POST)

```
POST /articles
Authorization: Bearer eyJhbGci...
X-Fingerprint: my-laptop-123
X-Request-Nonce: 550e8400-e29b-41d4-a716-446655440000
X-Request-Timestamp: 1713096000000
Content-Type: application/json

{
  "title": "New Article",
  "content": "Content here",
  "published": true
}

Flow:
1. AppThrottlerGuard → ✅ Rate limit OK
2. TieredSecurityGuard
   a. Check tier → AUTHENTICATED required
   b. Extract Bearer token
   c. Decrypt JWE → payload
   d. Validate expiration → ✅ Not expired
   e. Validate fingerprint → ✅ Matches
   f. Validate tier → ✅ AUTHENTICATED >= AUTHENTICATED
   g. Attach user to request
3. ReplayProtectionInterceptor
   a. Check method → POST (mutating)
   b. Extract nonce → 550e8400-e29b-41d4-a716-446655440000
   c. Extract timestamp → 1713096000000
   d. Validate timestamp → ✅ Within 5 minutes
   e. Check nonce in cache → ✅ Not found (first use)
   f. Store nonce with TTL → replay:nonce:user-123:/articles:550e8400...
4. ArticlesController.create()
   a. Create article with req.user.id as author
   b. Invalidate articles cache
5. Response: 201 Created
```

---

### Example 5: Replay Attack Blocked

```
POST /articles (REUSE SAME NONCE)
Authorization: Bearer eyJhbGci...
X-Fingerprint: my-laptop-123
X-Request-Nonce: 550e8400-e29b-41d4-a716-446655440000  ← SAME!
X-Request-Timestamp: 1713096000000
Content-Type: application/json

{
  "title": "Another Article",
  "content": "Trying to replay",
  "published": true
}

Flow:
1. AppThrottlerGuard → ✅ Rate limit OK
2. TieredSecurityGuard → ✅ Auth OK
3. ReplayProtectionInterceptor
   a. Check method → POST (mutating)
   b. Extract nonce → 550e8400-e29b-41d4-a716-446655440000
   c. Extract timestamp → 1713096000000
   d. Validate timestamp → ✅ Within 5 minutes
   e. Check nonce in cache → ❌ FOUND! (already used)
   f. REJECT REQUEST
4. Response: 403 Forbidden
   {
     "statusCode": 403,
     "message": "Replay attack detected"
   }
```

---

## 📊 Security Metrics

### Protection Levels

| Feature | Protection Level | Performance Impact |
|---------|-----------------|-------------------|
| JWE Encryption | 🔒🔒🔒🔒🔒 Very High | ~10ms |
| Fingerprint Binding | 🔒🔒🔒🔒 High | ~1ms |
| Replay Protection | 🔒🔒🔒🔒🔒 Very High | ~5ms |
| Rate Limiting | 🔒🔒🔒 Medium | ~1ms |
| Tiered Security | 🔒🔒🔒🔒 High | ~1ms |

### Attack Vectors Mitigated

✅ Token theft (JWE encryption)  
✅ Token reuse from different device (Fingerprint)  
✅ Replay attacks (Nonce + Timestamp)  
✅ Brute force attacks (Rate limiting)  
✅ DOS/DDOS attacks (Rate limiting)  
✅ Unauthorized access (Tiered security)  
✅ Privilege escalation (Tier hierarchy)  
✅ Man-in-the-middle (Replay protection)  

---

## 🎯 Best Practices

### For API Clients

1. **Always use HTTPS** in production
2. **Store tokens securely** (not in localStorage for web)
3. **Generate fresh nonce** for each mutating request
4. **Use stable fingerprint** per device
5. **Handle 429 responses** with exponential backoff
6. **Refresh tokens** before expiration
7. **Clear tokens** on logout

### For Server Configuration

1. **Use strong secrets** (32+ characters)
2. **Rotate secrets** periodically
3. **Enable Memcached** for production
4. **Monitor rate limits** and adjust as needed
5. **Set up alerts** for security events
6. **Log all authentication** failures
7. **Regular security audits**

---

**Last Updated:** April 14, 2026  
**Architecture Version:** 1.0  
**Status:** Production Ready ✅
