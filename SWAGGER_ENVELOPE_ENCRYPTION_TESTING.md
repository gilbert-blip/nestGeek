# Swagger Testing Guide: Envelope Encryption

**Quick guide to test envelope encryption in Swagger UI**

---

## Prerequisites

1. **Start the server**
```bash
npm run start:dev
```

2. **Open Swagger UI**
```
http://localhost:3001/api
```

---

## Step-by-Step Testing

### Step 1: Register & Login

1. **Register a new user**
   - Expand `POST /auth/register`
   - Click "Try it out"
   - Request body:
   ```json
   {
     "email": "test@example.com",
     "password": "Test123!@#",
     "firstName": "Test",
     "lastName": "User"
   }
   ```
   - Click "Execute"
   - Should return 201 Created

2. **Login**
   - Expand `POST /auth/login`
   - Click "Try it out"
   - Request body:
   ```json
   {
     "email": "test@example.com",
     "password": "Test123!@#"
   }
   ```
   - Click "Execute"
   - Copy the `access_token` from the response

3. **Authorize Swagger**
   - Click the "Authorize" button (top right, lock icon)
   - In the "Value" field, paste: `Bearer <your-access-token>`
   - Example: `Bearer eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..`
   - Click "Authorize"
   - Click "Close"

---

### Step 2: Test Encryption

1. **Navigate to Envelope Encryption section**
   - Scroll down to "Envelope Encryption" tag
   - You'll see 5 endpoints

2. **Encrypt Data**
   - Expand `POST /encryption/encrypt`
   - Click "Try it out"
   - Request body:
   ```json
   {
     "data": "Sensitive user data: SSN 123-45-6789, Credit Card: 4532-1234-5678-9010",
     "context": {
       "userId": "12345",
       "dataType": "pii",
       "environment": "production"
     }
   }
   ```
   - Click "Execute"
   - **Expected Response (200 OK)**:
   ```json
   {
     "ciphertext": "SGVsbG8gV29ybGQ=...",
     "encryptedDek": "ZW5jcnlwdGVkRGVr...",
     "keyId": "local-kek-v1",
     "algorithm": "aes-256-gcm",
     "iv": "cmFuZG9tSVY=...",
     "authTag": "YXV0aFRhZw==...",
     "context": {
       "userId": "12345",
       "dataType": "pii",
       "environment": "production"
     },
     "encryptedAt": "2026-04-15T10:30:00.000Z"
   }
   ```
   - **IMPORTANT**: Copy the entire response JSON

---

### Step 3: Test Decryption

1. **Decrypt Data**
   - Expand `POST /encryption/decrypt`
   - Click "Try it out"
   - Paste the entire encrypted payload from Step 2
   - Click "Execute"
   - **Expected Response (200 OK)**:
   ```json
   {
     "plaintext": "Sensitive user data: SSN 123-45-6789, Credit Card: 4532-1234-5678-9010",
     "keyId": "local-kek-v1",
     "encryptedAt": "2026-04-15T10:30:00.000Z"
   }
   ```
   - ✅ You should see your original data!

---

### Step 4: Test Key Rotation (Re-encryption)

1. **Re-encrypt with Current Key**
   - Expand `POST /encryption/re-encrypt`
   - Click "Try it out"
   - Paste the encrypted payload from Step 2
   - Click "Execute"
   - **Expected Response (200 OK)**:
   ```json
   {
     "ciphertext": "bmV3Q2lwaGVydGV4dA==...",
     "encryptedDek": "bmV3RW5jcnlwdGVkRGVr...",
     "keyId": "local-kek-v1",
     "algorithm": "aes-256-gcm",
     "iv": "bmV3SXY=...",
     "authTag": "bmV3QXV0aFRhZw==...",
     "encryptedAt": "2026-04-15T11:00:00.000Z"
   }
   ```
   - Notice: Different `ciphertext`, `iv`, `authTag`, and `encryptedAt`
   - Same `keyId` (because we're using the same KEK)

2. **Decrypt the Re-encrypted Data**
   - Use `POST /encryption/decrypt` again
   - Paste the new encrypted payload
   - Should return the same original plaintext ✅

---

### Step 5: Test Validation

1. **Validate Encrypted Data**
   - Expand `POST /encryption/validate`
   - Click "Try it out"
   - Paste any encrypted payload
   - Click "Execute"
   - **Expected Response (200 OK)**:
   ```json
   {
     "canDecrypt": true,
     "keyId": "local-kek-v1",
     "message": "Key is available for decryption"
   }
   ```

---

### Step 6: Get Key Information

1. **Get Current Key ID**
   - Expand `POST /encryption/key-info`
   - Click "Try it out"
   - Click "Execute"
   - **Expected Response (200 OK)**:
   ```json
   {
     "currentKeyId": "local-kek-v1",
     "provider": "local",
     "message": "All new encryptions will use this key"
   }
   ```

---

## Testing Scenarios

### Scenario 1: Encrypt User PII
```json
{
  "data": "{\"ssn\":\"123-45-6789\",\"dob\":\"1990-01-01\",\"address\":\"123 Main St\"}",
  "context": {
    "userId": "user-001",
    "dataType": "pii",
    "purpose": "user-profile"
  }
}
```

### Scenario 2: Encrypt Payment Information
```json
{
  "data": "{\"cardNumber\":\"4532123456789010\",\"cvv\":\"123\",\"expiry\":\"12/25\"}",
  "context": {
    "userId": "user-001",
    "dataType": "payment",
    "purpose": "checkout"
  }
}
```

### Scenario 3: Encrypt Medical Records
```json
{
  "data": "Patient diagnosis: Type 2 Diabetes. Medications: Metformin 500mg",
  "context": {
    "patientId": "patient-001",
    "dataType": "medical",
    "hipaaCompliant": "true"
  }
}
```

### Scenario 4: Large Data Encryption
```json
{
  "data": "Lorem ipsum dolor sit amet, consectetur adipiscing elit... [1MB of text]",
  "context": {
    "documentId": "doc-001",
    "dataType": "document"
  }
}
```

---

## Error Testing

### Test 1: Empty Data
```json
{
  "data": "",
  "context": {}
}
```
**Expected**: 500 Internal Server Error - "Plaintext cannot be empty"

### Test 2: Invalid Encrypted Payload
```json
{
  "ciphertext": "invalid-base64",
  "encryptedDek": "invalid",
  "keyId": "fake-key",
  "algorithm": "aes-256-gcm",
  "iv": "invalid",
  "authTag": "invalid",
  "encryptedAt": "2026-04-15T10:30:00.000Z"
}
```
**Expected**: 500 Internal Server Error - "Decryption failed"

### Test 3: Tampered Ciphertext
1. Encrypt some data
2. Modify the `ciphertext` field (change a few characters)
3. Try to decrypt
**Expected**: 500 Internal Server Error - Authentication tag verification failed

### Test 4: Missing Authentication
1. Click "Authorize" and click "Logout"
2. Try any encryption endpoint
**Expected**: 401 Unauthorized - "Bearer token required"

---

## Performance Testing

### Test Concurrent Encryptions
1. Open multiple browser tabs
2. Execute `POST /encryption/encrypt` simultaneously in all tabs
3. All should succeed with different IVs and ciphertexts

### Test Large Payload
```json
{
  "data": "[Generate 1MB of text data]",
  "context": {
    "size": "1MB"
  }
}
```
Should complete in < 1 second

---

## Security Verification

### ✅ Verify These Security Features:

1. **Authentication Required**
   - All endpoints require Bearer token
   - Without token → 401 Unauthorized

2. **Unique Encryption**
   - Encrypt same data twice
   - Different `ciphertext`, `iv`, `authTag` each time

3. **Integrity Protection**
   - Modify any field in encrypted payload
   - Decryption fails with authentication error

4. **Context Binding**
   - Encrypt with context
   - Decrypt without matching context → Fails

5. **Key Isolation**
   - Each encryption uses unique DEK
   - DEK is never exposed in API responses

---

## Troubleshooting

### Issue: 401 Unauthorized
**Solution**: 
- Re-login to get fresh token
- Click "Authorize" and add token with "Bearer " prefix

### Issue: 500 Internal Server Error
**Solution**:
- Check server logs: `npm run start:dev`
- Verify `.env` has `ENVELOPE_MASTER_KEY` set
- Ensure key is at least 32 characters

### Issue: Decryption fails
**Solution**:
- Ensure you're using the complete encrypted payload
- Don't modify any fields
- Check that `keyId` matches current key

### Issue: "Key not available"
**Solution**:
- Key rotation occurred
- Use `POST /encryption/re-encrypt` to migrate data

---

## Complete Test Checklist

- [ ] Register new user
- [ ] Login and get token
- [ ] Authorize Swagger with token
- [ ] Encrypt simple text data
- [ ] Decrypt and verify original data
- [ ] Encrypt with context
- [ ] Re-encrypt (key rotation)
- [ ] Validate encrypted payload
- [ ] Get current key info
- [ ] Test error cases (empty data, invalid payload)
- [ ] Test without authentication
- [ ] Test tampered data
- [ ] Verify unique encryption (same data → different ciphertext)

---

## Next Steps

After testing in Swagger:

1. **Integrate into your application**
   - Use `EncryptionService` in your services
   - Encrypt sensitive data before storing in database
   - Decrypt when retrieving

2. **Set up key rotation**
   - Implement lazy rotation strategy
   - Use `reEncrypt()` method
   - Monitor key usage

3. **Production deployment**
   - Switch to AWS KMS provider
   - Set strong `ENVELOPE_MASTER_KEY`
   - Enable monitoring and alerting

---

**Happy Testing! 🔐**

For more details, see:
- `COMPLETE_FEATURE_FLOWS.md` - All feature flows
- `ENVELOPE_ENCRYPTION_GUIDE.md` - Implementation guide
- `src/encryption/README.md` - Technical documentation
