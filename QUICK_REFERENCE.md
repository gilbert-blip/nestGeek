# Quick Reference Card
## NestGeek API - Essential Commands & Examples

---

## 🚀 Server Commands

```bash
# Start development server
npm run start:dev

# Start production server
npm run build && npm run start:prod

# Run all tests
npm test

# Run specific tests
npm test -- <test-name>

# Generate OpenAPI spec
npm run openapi:pull

# Generate TypeScript SDK
npm run openapi:sdk
```

---

## 🔐 Authentication Flow

### 1. Register
```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

### 2. Login (with fingerprint)
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -H "X-Fingerprint: my-device-123" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'

# Save the access_token from response
```

### 3. Access Protected Endpoint
```bash
curl http://localhost:3001/auth/profile \
  -H "Authorization: Bearer <your-token>" \
  -H "X-Fingerprint: my-device-123"
```

---

## 📝 CRUD Operations

### Create Article (with replay protection)
```bash
curl -X POST http://localhost:3001/articles \
  -H "Authorization: Bearer <token>" \
  -H "X-Fingerprint: my-device-123" \
  -H "X-Request-Nonce: $(uuidgen)" \
  -H "X-Request-Timestamp: $(date +%s000)" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Article",
    "content": "Article content here",
    "published": true
  }'
```

### List Articles
```bash
curl http://localhost:3001/articles \
  -H "Authorization: Bearer <token>" \
  -H "X-Fingerprint: my-device-123"
```

### Get Single Article
```bash
curl http://localhost:3001/articles/<article-id> \
  -H "Authorization: Bearer <token>" \
  -H "X-Fingerprint: my-device-123"
```

### Update Article
```bash
curl -X PATCH http://localhost:3001/articles/<article-id> \
  -H "Authorization: Bearer <token>" \
  -H "X-Fingerprint: my-device-123" \
  -H "X-Request-Nonce: $(uuidgen)" \
  -H "X-Request-Timestamp: $(date +%s000)" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Title"
  }'
```

### Delete Article
```bash
curl -X DELETE http://localhost:3001/articles/<article-id> \
  -H "Authorization: Bearer <token>" \
  -H "X-Fingerprint: my-device-123" \
  -H "X-Request-Nonce: $(uuidgen)" \
  -H "X-Request-Timestamp: $(date +%s000)"
```

---

## 🧪 Testing Features

### Test Replay Protection
```bash
NONCE=$(uuidgen)
TIMESTAMP=$(date +%s000)

# First request (works)
curl -X POST http://localhost:3001/articles \
  -H "Authorization: Bearer <token>" \
  -H "X-Request-Nonce: $NONCE" \
  -H "X-Request-Timestamp: $TIMESTAMP" \
  -d '{"title":"Test","content":"Content","published":true}'

# Reuse nonce (fails with 403)
curl -X POST http://localhost:3001/articles \
  -H "Authorization: Bearer <token>" \
  -H "X-Request-Nonce: $NONCE" \
  -H "X-Request-Timestamp: $TIMESTAMP" \
  -d '{"title":"Another","content":"Content","published":true}'
```

### Test Fingerprint Validation
```bash
# Login with fingerprint
curl -X POST http://localhost:3001/auth/login \
  -H "X-Fingerprint: device-123" \
  -d '{"email":"user@example.com","password":"pass123"}'

# Use same fingerprint (works)
curl http://localhost:3001/auth/profile \
  -H "Authorization: Bearer <token>" \
  -H "X-Fingerprint: device-123"

# Use different fingerprint (fails with 403)
curl http://localhost:3001/auth/profile \
  -H "Authorization: Bearer <token>" \
  -H "X-Fingerprint: different-device"
```

### Test Rate Limiting
```bash
# Make 11 rapid requests (limit is 10)
for i in {1..11}; do
  echo "Request $i:"
  curl -s -o /dev/null -w "HTTP %{http_code}\n" \
    http://localhost:3001/auth/profile \
    -H "Authorization: Bearer <token>"
done
# 11th request returns 429
```

---

## 🔧 Configuration

### Environment Variables (.env)
```env
# Database
DATABASE_URL="mysql://user:pass@localhost:3306/nestgeek"

# JWT/JWE
JWT_SECRET="your-jwt-secret-min-32-chars"
JWT_EXPIRES_IN="7d"
JWE_SECRET_KEY="your-256-bit-secret-key-for-jwe-encryption-must-be-32-chars"
JWE_ALGORITHM=A256GCM
JWE_KEY_WRAP_ALG=A256KW

# Security
FINGERPRINT_SALT="unique-salt-for-fingerprint-hashing-min-16-chars"
FINGERPRINT_ENABLED=true
REPLAY_NONCE_TTL=300000

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=10

# Caching (Memcached optional)
CACHE_TTL=300
MEMCACHED_SERVERS=127.0.0.1:11211
MEMCACHED_RETRIES=2
MEMCACHED_RETRY_DELAY_MS=1000
MEMCACHED_TIMEOUT_MS=2000

# Application
PORT=3001
NODE_ENV=development
CORS_ORIGIN=*
```

---

## 📊 Required Headers

### For All Authenticated Requests
```
Authorization: Bearer <jwe-token>
X-Fingerprint: <stable-device-id>  (if used at login)
```

### For Mutating Requests (POST/PATCH/DELETE)
```
Authorization: Bearer <jwe-token>
X-Fingerprint: <stable-device-id>  (if used at login)
X-Request-Nonce: <uuid>  (fresh for each request)
X-Request-Timestamp: <unix-ms>  (current timestamp)
Content-Type: application/json
```

---

## 🐛 Common Issues & Solutions

### Issue: 401 Unauthorized
**Solution:** Check token is valid and in format `Bearer <token>`

### Issue: 403 Forbidden (Replay)
**Solution:** Use fresh nonce (UUID) for each request

### Issue: 403 Forbidden (Fingerprint)
**Solution:** Use same fingerprint as login

### Issue: 429 Too Many Requests
**Solution:** Wait 60 seconds or increase `THROTTLE_LIMIT`

### Issue: Memcached connection error
**Solution:** 
```bash
# Install and start Memcached
brew install memcached && brew services start memcached
# Or comment out MEMCACHED_SERVERS in .env
```

---

## 📚 Documentation Links

- **Swagger UI:** http://localhost:3001/api
- **Feature Verification:** `FEATURE_VERIFICATION_REPORT.md`
- **Testing Guide:** `FEATURE_DEMONSTRATION_GUIDE.md`
- **Architecture:** `SECURITY_ARCHITECTURE_OVERVIEW.md`
- **Test Results:** `TEST_RESULTS_SUMMARY.md`
- **Final Status:** `FINAL_STATUS_REPORT.md`

---

## 🎯 Security Decorators

```typescript
// Public endpoint (no auth)
@Public()

// Authenticated endpoint
@Authenticated()

// Privileged endpoint
@Privileged()

// Admin only
@AdminOnly()

// Custom combination
@Secure({
  tier: TrustTier.PRIVILEGED,
  roles: ['editor', 'moderator'],
  scopes: ['write:all', 'delete:all']
})

// Role-based
@Roles('admin', 'moderator')

// Scope-based
@Scopes('read:articles', 'write:articles')
```

---

## 📦 SDK Usage

### Node SDK
```typescript
import { createNodeFingerprint, replayHeaders } from '@nestgeek/sdk';

const fingerprint = createNodeFingerprint({ deviceId: 'my-server-123' });
const replay = replayHeaders();

// Use in requests
headers: {
  'Authorization': `Bearer ${token}`,
  'X-Fingerprint': fingerprint,
  'X-Request-Nonce': replay['X-Request-Nonce'],
  'X-Request-Timestamp': replay['X-Request-Timestamp']
}
```

### Generated API SDK
```typescript
import { OpenAPI, AuthService, ArticlesService, createReplayHeaders } 
  from './packages/api-sdk/api';

OpenAPI.BASE = 'http://localhost:3001';

// Login
const { data } = await AuthService.authControllerLogin({
  requestBody: { email: 'user@example.com', password: 'pass123' },
  xFingerprint: 'device-123'
});

OpenAPI.TOKEN = data.access_token;

// Read
const articles = await ArticlesService.articlesControllerFindAll({
  xFingerprint: 'device-123'
});

// Write
const replay = createReplayHeaders();
await ArticlesService.articlesControllerCreate({
  requestBody: { title: 'New', content: 'Content', published: true },
  xFingerprint: 'device-123',
  xRequestNonce: replay['X-Request-Nonce'],
  xRequestTimestamp: replay['X-Request-Timestamp']
});
```

---

## ✅ Quick Verification

```bash
# 1. Start server
npm run start:dev

# 2. Check it's running
curl http://localhost:3001/api

# 3. Run tests
npm test

# 4. Test authentication
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"pass123","firstName":"Test","lastName":"User"}'

# 5. Check Swagger
open http://localhost:3001/api
```

---

**Last Updated:** April 14, 2026  
**Status:** All Features Working ✅
