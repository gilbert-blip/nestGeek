# Quick Test Reference Card

**Fast reference for testing all features**

---

## 🚀 Quick Start (2 minutes)

```bash
# 1. Start server
npm run start:dev

# 2. Open browser
http://localhost:3001/api

# 3. Register
POST /auth/register
{
  "email": "test@example.com",
  "password": "Test123!@#",
  "firstName": "Test",
  "lastName": "User"
}

# 4. Login & copy token
POST /auth/login
{
  "email": "test@example.com",
  "password": "Test123!@#"
}

# 5. Authorize (click lock icon)
Bearer <paste-token-here>
```

---

## 📋 Feature Test Checklist

### ✅ 1. Envelope Encryption
```
POST /encryption/encrypt
{
  "data": "Secret: SSN 123-45-6789",
  "context": {"userId": "123"}
}
→ Copy response

POST /encryption/decrypt
→ Paste encrypted payload
→ Verify original data returned
```

### ✅ 2. JWE Token Encryption
```
Login → Token is JWE encrypted
Try endpoint without token → 401
Try with token → Works
```

### ✅ 3. Fingerprint Security
```
Login from Browser A → Works
Copy token to Browser B → Fails (403)
```

### ✅ 4. Replay Protection
```
POST /articles with header:
X-Request-Nonce: test-123
→ Works first time
→ Fails second time (409)
```

### ✅ 5. Rate Limiting
```
Make 10 requests quickly → All work
Make 11th request → 429 Too Many Requests
```

### ✅ 6. Memcached Caching
```
Check logs for:
"Memcached cache enabled" or
"Falling back to in-memory cache"
```

### ✅ 7. Tiered Security
```
Login as user → tier: AUTHENTICATED
Try PUBLIC endpoint → Works
Try ADMIN endpoint → Fails (403)
```

### ✅ 8. Swagger Docs
```
All endpoints documented ✓
Try-it-out works ✓
Schemas visible ✓
```

---

## 🧪 Test Commands

```bash
# All tests
npm test

# Specific feature
npm test -- encryption.service.spec.ts
npm test -- jwe.service.spec.ts
npm test -- fingerprint.service.spec.ts
npm test -- replay.service.spec.ts
npm test -- cache.integration.spec.ts
npm test -- tiered-security.guard.spec.ts

# Watch mode
npm test -- --watch

# Build
npm run build
```

---

## 📁 Key Files Quick Reference

```
Envelope Encryption:
  src/encryption/encryption.service.ts
  src/encryption/encryption.controller.ts
  src/encryption/encryption.service.spec.ts

JWE:
  src/security/jwe.service.ts
  src/security/jwe.service.spec.ts

Fingerprint:
  src/security/fingerprint.service.ts
  src/security/fingerprint.service.spec.ts

Replay Protection:
  src/security/replay.service.ts
  src/security/interceptors/replay-protection.interceptor.ts

Rate Limiting:
  src/security/guards/app-throttler.guard.ts

Caching:
  src/cache/cache.service.ts
  src/cache/cache.integration.spec.ts

Tiered Security:
  src/security/guards/tiered-security.guard.ts
  src/security/decorators/security.decorators.ts
```

---

## 🔧 Environment Variables

```env
# Must change before production
ENVELOPE_MASTER_KEY="min-32-chars"
JWE_SECRET_KEY="min-32-chars"
FINGERPRINT_SALT="min-16-chars"

# Optional
MEMCACHED_SERVERS=127.0.0.1:11211
THROTTLE_LIMIT=10
THROTTLE_TTL=60
```

---

## 📊 Test Results

```
✅ 89/89 tests passing
✅ 18/18 test suites passing
✅ Build successful
✅ No TypeScript errors
```

---

## 🎯 Swagger Endpoints

### Auth
- POST /auth/register
- POST /auth/login

### Articles
- GET /articles
- POST /articles
- GET /articles/:id
- PATCH /articles/:id
- DELETE /articles/:id

### Encryption (NEW)
- POST /encryption/encrypt
- POST /encryption/decrypt
- POST /encryption/re-encrypt
- POST /encryption/validate
- POST /encryption/key-info

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| 401 Unauthorized | Re-login, click Authorize |
| 429 Too Many Requests | Wait 60 seconds |
| 409 Conflict | Change nonce header |
| 403 Forbidden | Check tier/role requirements |
| 500 Server Error | Check .env variables |

---

## 📚 Documentation

- `COMPLETE_FEATURE_FLOWS.md` - All features explained
- `SWAGGER_ENVELOPE_ENCRYPTION_TESTING.md` - Step-by-step guide
- `IMPLEMENTATION_COMPLETE.md` - Implementation summary

---

## ⚡ One-Liner Tests

```bash
# Test encryption
curl -X POST http://localhost:3001/encryption/encrypt \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"data":"test","context":{}}'

# Test rate limit
for i in {1..11}; do curl http://localhost:3001/articles; done

# Run all tests
npm test

# Check build
npm run build
```

---

**Status**: All features working ✅  
**Tests**: 89/89 passing ✅  
**Ready**: Production (change secrets) ✅
