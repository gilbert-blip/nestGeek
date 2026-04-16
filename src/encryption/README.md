# Envelope Encryption Module

Production-ready envelope encryption implementation for NestJS with swappable KEK providers.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [Key Rotation Strategy](#key-rotation-strategy)
- [Security Considerations](#security-considerations)
- [API Reference](#api-reference)

---

## Overview

### What is Envelope Encryption?

Envelope encryption is a practice of encrypting data with a Data Encryption Key (DEK), and then encrypting the DEK with a Key Encryption Key (KEK). This provides several benefits:

1. **Performance**: Only the small DEK is encrypted with the KEK (not the entire payload)
2. **Scalability**: Can encrypt large data without KEK provider limits
3. **Flexibility**: Easy to rotate KEK without re-encrypting all data
4. **Security**: Each payload gets a unique DEK

### How It Works

```
┌─────────────────────────────────────────────────────────────┐
│                    ENCRYPTION FLOW                           │
└─────────────────────────────────────────────────────────────┘

1. Generate random DEK (256-bit)
   ┌──────────────┐
   │  Random DEK  │
   └──────┬───────┘
          │
2. Encrypt data with DEK (AES-256-GCM)
   │
   ▼
   ┌──────────────────────────────────┐
   │  Plaintext  →  Ciphertext + IV   │
   └──────────────────────────────────┘
          │
3. Wrap DEK with KEK
   │
   ▼
   ┌──────────────────────────────────┐
   │  DEK  →  Encrypted DEK (via KEK) │
   └──────────────────────────────────┘
          │
4. Store together
   │
   ▼
   ┌──────────────────────────────────┐
   │  Ciphertext + Encrypted DEK      │
   │  + IV + Auth Tag + Key ID        │
   └──────────────────────────────────┘
```

---

## Architecture

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                    EncryptionModule                          │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              EncryptionService                          │ │
│  │  • encrypt()   - Envelope encryption                   │ │
│  │  • decrypt()   - Envelope decryption                   │ │
│  │  • reEncrypt() - Key rotation                          │ │
│  └────────────────┬───────────────────────────────────────┘ │
│                   │                                          │
│                   │ Uses                                     │
│                   ▼                                          │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              IKekProvider (Interface)                   │ │
│  │  • encrypt()   - Wrap DEK                              │ │
│  │  • decrypt()   - Unwrap DEK                            │ │
│  └────────────────┬───────────────────────────────────────┘ │
│                   │                                          │
│         ┌─────────┴─────────┬──────────────┐                │
│         │                   │              │                │
│         ▼                   ▼              ▼                │
│  ┌─────────────┐   ┌──────────────┐  ┌──────────────┐     │
│  │   Local     │   │   AWS KMS    │  │   Custom     │     │
│  │  Provider   │   │   Provider   │  │   Provider   │     │
│  └─────────────┘   └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

### Provider Strategy Pattern

The module uses a strategy pattern for KEK providers, allowing you to:
- Start with local encryption for development
- Switch to AWS KMS for production
- Implement custom providers (Azure Key Vault, Google Cloud KMS, etc.)
- Change providers without modifying application code

---

## Installation

### 1. Copy Module Files

The encryption module is already in your project at `src/encryption/`.

### 2. Install Dependencies (Optional)

For AWS KMS support:
```bash
npm install @aws-sdk/client-kms
```

### 3. Import Module

```typescript
// app.module.ts
import { EncryptionModule } from './encryption/encryption.module';

@Module({
  imports: [
    EncryptionModule.forRoot({
      provider: 'local', // or 'aws-kms'
      isGlobal: true,
    }),
    // ... other modules
  ],
})
export class AppModule {}
```

---

## Configuration

### Environment Variables

#### Local Provider (Development)

```env
# KEK Provider Type
ENVELOPE_KEK_PROVIDER=local

# Master Key (minimum 32 characters)
ENVELOPE_MASTER_KEY="your-master-key-min-32-chars-change-in-production"
```

#### AWS KMS Provider (Production)

```env
# KEK Provider Type
ENVELOPE_KEK_PROVIDER=aws-kms

# AWS KMS Configuration
AWS_KMS_KEY_ID=arn:aws:kms:us-east-1:123456789012:key/12345678-1234-1234-1234-123456789012
AWS_REGION=us-east-1

# AWS Credentials (if not using IAM role)
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
```

### Security Best Practices

1. **Never commit secrets to version control**
2. **Use AWS Secrets Manager or HashiCorp Vault** for master keys
3. **Rotate keys regularly** (see Key Rotation Strategy)
4. **Use IAM roles** instead of access keys when possible
5. **Enable CloudTrail** for KMS audit logging

---

## Usage

### Basic Encryption/Decryption

```typescript
import { Injectable } from '@nestjs/common';
import { EncryptionService } from './encryption/encryption.service';

@Injectable()
export class MyService {
  constructor(private readonly encryptionService: EncryptionService) {}

  async encryptSensitiveData(data: string): Promise<string> {
    const plaintext = Buffer.from(data, 'utf8');
    
    const encrypted = await this.encryptionService.encrypt(plaintext, {
      dataType: 'user-pii',
      purpose: 'storage',
    });

    // Store encrypted payload in database
    return JSON.stringify(encrypted);
  }

  async decryptSensitiveData(encryptedJson: string): Promise<string> {
    const encrypted = JSON.parse(encryptedJson);
    
    const decrypted = await this.encryptionService.decrypt(encrypted);
    
    return decrypted.plaintext.toString('utf8');
  }
}
```

### Encrypting User PII

```typescript
import { Injectable } from '@nestjs/common';
import { EncryptionService, EncryptedPayload } from './encryption/encryption.service';

interface UserPii {
  ssn: string;
  creditCard: string;
  bankAccount: string;
}

@Injectable()
export class UserService {
  constructor(
    private readonly encryptionService: EncryptionService,
    private readonly prisma: PrismaService,
  ) {}

  async storeUserPii(userId: string, pii: UserPii): Promise<void> {
    // Encrypt PII
    const plaintext = Buffer.from(JSON.stringify(pii), 'utf8');
    const encrypted = await this.encryptionService.encrypt(plaintext, {
      userId,
      dataType: 'pii',
      environment: process.env.NODE_ENV,
    });

    // Store in database
    await this.prisma.userPii.create({
      data: {
        userId,
        encryptedData: JSON.stringify(encrypted),
        keyId: encrypted.keyId,
        encryptedAt: new Date(encrypted.encryptedAt),
      },
    });
  }

  async getUserPii(userId: string): Promise<UserPii> {
    // Retrieve from database
    const record = await this.prisma.userPii.findUnique({
      where: { userId },
    });

    if (!record) {
      throw new Error('User PII not found');
    }

    // Decrypt
    const encrypted = JSON.parse(record.encryptedData);
    const decrypted = await this.encryptionService.decrypt(encrypted);

    return JSON.parse(decrypted.plaintext.toString('utf8'));
  }
}
```

### Encrypting Article Content

```typescript
import { Injectable } from '@nestjs/common';
import { EncryptionService } from './encryption/encryption.service';
import { PrismaService } from './database/prisma.service';

@Injectable()
export class ArticlesService {
  constructor(
    private readonly encryptionService: EncryptionService,
    private readonly prisma: PrismaService,
  ) {}

  async createEncryptedArticle(
    title: string,
    content: string,
    authorId: string,
  ): Promise<any> {
    // Encrypt content
    const plaintext = Buffer.from(content, 'utf8');
    const encrypted = await this.encryptionService.encrypt(plaintext, {
      dataType: 'article-content',
      authorId,
    });

    // Create article with encrypted content
    const article = await this.prisma.article.create({
      data: {
        title,
        encryptedContent: JSON.stringify(encrypted),
        contentKeyId: encrypted.keyId,
        authorId,
        published: false,
      },
    });

    return article;
  }

  async getArticleWithDecryptedContent(articleId: string): Promise<any> {
    const article = await this.prisma.article.findUnique({
      where: { id: articleId },
      include: { author: true },
    });

    if (!article) {
      throw new Error('Article not found');
    }

    // Decrypt content
    const encrypted = JSON.parse(article.encryptedContent);
    const decrypted = await this.encryptionService.decrypt(encrypted);
    const content = decrypted.plaintext.toString('utf8');

    return {
      ...article,
      content, // Decrypted content
      encryptedContent: undefined, // Remove encrypted version
    };
  }
}
```

### Controller Example

```typescript
import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { EncryptionService } from './encryption/encryption.service';

@Controller('secure-data')
export class SecureDataController {
  constructor(private readonly encryptionService: EncryptionService) {}

  @Post('encrypt')
  async encrypt(@Body() body: { data: string }): Promise<any> {
    const plaintext = Buffer.from(body.data, 'utf8');
    const encrypted = await this.encryptionService.encrypt(plaintext);

    return {
      encrypted: encrypted.ciphertext,
      keyId: encrypted.keyId,
      encryptedAt: encrypted.encryptedAt,
    };
  }

  @Post('decrypt')
  async decrypt(@Body() encryptedPayload: any): Promise<any> {
    const decrypted = await this.encryptionService.decrypt(encryptedPayload);

    return {
      data: decrypted.plaintext.toString('utf8'),
      keyId: decrypted.keyId,
    };
  }
}
```

---

## Key Rotation Strategy

### Why Rotate Keys?

1. **Security Best Practice**: Limit exposure if key is compromised
2. **Compliance**: Many regulations require periodic key rotation
3. **Incident Response**: Rotate after suspected compromise

### Rotation Approaches

#### 1. Lazy Rotation (Recommended)

Re-encrypt data on access:

```typescript
@Injectable()
export class DataService {
  constructor(private readonly encryptionService: EncryptionService) {}

  async getData(id: string): Promise<any> {
    const record = await this.db.findOne({ id });
    const encrypted = JSON.parse(record.encryptedData);

    // Check if needs re-encryption
    const currentKeyId = await this.encryptionService.getCurrentKeyId();
    if (encrypted.keyId !== currentKeyId) {
      // Re-encrypt with new key
      const reEncrypted = await this.encryptionService.reEncrypt(encrypted);
      
      // Update database
      await this.db.update(
        { id },
        { encryptedData: JSON.stringify(reEncrypted), keyId: reEncrypted.keyId }
      );

      // Decrypt and return
      const decrypted = await this.encryptionService.decrypt(reEncrypted);
      return decrypted.plaintext;
    }

    // Decrypt with current key
    const decrypted = await this.encryptionService.decrypt(encrypted);
    return decrypted.plaintext;
  }
}
```

#### 2. Batch Rotation

Background job to re-encrypt all data:

```typescript
@Injectable()
export class KeyRotationService {
  constructor(
    private readonly encryptionService: EncryptionService,
    private readonly prisma: PrismaService,
  ) {}

  async rotateAllUserPii(): Promise<void> {
    const currentKeyId = await this.encryptionService.getCurrentKeyId();

    // Find all records with old key
    const oldRecords = await this.prisma.userPii.findMany({
      where: {
        keyId: { not: currentKeyId },
      },
    });

    console.log(`Found ${oldRecords.length} records to re-encrypt`);

    // Re-encrypt in batches
    for (const record of oldRecords) {
      try {
        const encrypted = JSON.parse(record.encryptedData);
        const reEncrypted = await this.encryptionService.reEncrypt(encrypted);

        await this.prisma.userPii.update({
          where: { id: record.id },
          data: {
            encryptedData: JSON.stringify(reEncrypted),
            keyId: reEncrypted.keyId,
          },
        });

        console.log(`Re-encrypted record ${record.id}`);
      } catch (error) {
        console.error(`Failed to re-encrypt record ${record.id}:`, error);
      }
    }
  }
}
```

#### 3. Scheduled Rotation

Using NestJS Schedule:

```typescript
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class ScheduledRotationService {
  constructor(private readonly keyRotationService: KeyRotationService) {}

  // Run every Sunday at 2 AM
  @Cron(CronExpression.EVERY_WEEK)
  async handleWeeklyRotation() {
    console.log('Starting weekly key rotation...');
    await this.keyRotationService.rotateAllUserPii();
    console.log('Weekly key rotation completed');
  }
}
```

### Rotation Timeline

```
┌─────────────────────────────────────────────────────────────┐
│                    KEY ROTATION TIMELINE                     │
└─────────────────────────────────────────────────────────────┘

Day 0: Generate new KEK (Key-2)
       ├─ Keep old KEK (Key-1) active for decryption
       └─ Start encrypting new data with Key-2

Day 1-30: Lazy rotation period
          ├─ New data encrypted with Key-2
          ├─ Old data decrypted with Key-1
          └─ Re-encrypt old data on access

Day 30: Run batch rotation job
        └─ Re-encrypt remaining Key-1 data to Key-2

Day 31: Verify all data uses Key-2
        └─ Check: SELECT COUNT(*) WHERE keyId = 'Key-1'

Day 32: Deactivate Key-1
        └─ Keep Key-1 in backup for 90 days

Day 122: Delete Key-1
         └─ Permanent deletion after retention period
```

### AWS KMS Automatic Rotation

If using AWS KMS, enable automatic rotation:

```bash
aws kms enable-key-rotation --key-id <key-id>
```

AWS KMS automatically:
- Rotates keys annually
- Keeps old key versions for decryption
- Transparently handles version selection

---

## Security Considerations

### 1. Key Storage

**Local Provider:**
- Store master key in AWS Secrets Manager, HashiCorp Vault, or similar
- Never commit keys to version control
- Use environment variables or secure configuration management

**AWS KMS:**
- Keys never leave AWS infrastructure
- Hardware Security Module (HSM) backing
- Automatic key rotation
- CloudTrail audit logging

### 2. Encryption Context

Always use encryption context for additional security:

```typescript
const encrypted = await encryptionService.encrypt(plaintext, {
  userId: '12345',
  dataType: 'pii',
  purpose: 'storage',
  environment: 'production',
});
```

Benefits:
- Additional authenticated data (AAD)
- Prevents ciphertext from being used in wrong context
- Logged in CloudTrail (AWS KMS)
- Must match during decryption

### 3. Memory Security

The service automatically clears sensitive data from memory:

```typescript
// DEK is cleared after encryption
dek.fill(0);

// Unwrapped DEK is cleared after decryption
unwrappedDek.plaintext.fill(0);
```

### 4. Error Handling

Never expose sensitive information in errors:

```typescript
try {
  const decrypted = await encryptionService.decrypt(encrypted);
} catch (error) {
  // Log detailed error server-side
  logger.error('Decryption failed', error);
  
  // Return generic error to client
  throw new Error('Failed to decrypt data');
}
```

### 5. Access Control

Implement proper access controls:

```typescript
@Injectable()
export class SecureDataService {
  async getUserData(userId: string, requestingUserId: string): Promise<any> {
    // Check authorization
    if (userId !== requestingUserId) {
      throw new ForbiddenException('Access denied');
    }

    // Decrypt only if authorized
    const encrypted = await this.db.findOne({ userId });
    return this.encryptionService.decrypt(encrypted);
  }
}
```

---

## API Reference

### EncryptionService

#### `encrypt(plaintext: Buffer, context?: Record<string, string>): Promise<EncryptedPayload>`

Encrypts data using envelope encryption.

**Parameters:**
- `plaintext`: Data to encrypt
- `context`: Optional encryption context for additional security

**Returns:** Encrypted payload with wrapped DEK

**Example:**
```typescript
const encrypted = await encryptionService.encrypt(
  Buffer.from('sensitive data'),
  { userId: '123', dataType: 'pii' }
);
```

#### `decrypt(payload: EncryptedPayload): Promise<DecryptedPayload>`

Decrypts envelope-encrypted data.

**Parameters:**
- `payload`: Encrypted payload from `encrypt()`

**Returns:** Decrypted plaintext with metadata

**Example:**
```typescript
const decrypted = await encryptionService.decrypt(encrypted);
console.log(decrypted.plaintext.toString());
```

#### `reEncrypt(oldPayload: EncryptedPayload, newContext?: Record<string, string>): Promise<EncryptedPayload>`

Re-encrypts data with current KEK (for key rotation).

**Parameters:**
- `oldPayload`: Payload encrypted with old key
- `newContext`: Optional new encryption context

**Returns:** Payload re-encrypted with current key

**Example:**
```typescript
const reEncrypted = await encryptionService.reEncrypt(oldEncrypted);
```

#### `canDecrypt(payload: EncryptedPayload): Promise<boolean>`

Checks if payload can be decrypted with available keys.

**Parameters:**
- `payload`: Encrypted payload to validate

**Returns:** True if decryption is possible

**Example:**
```typescript
if (await encryptionService.canDecrypt(encrypted)) {
  // Can decrypt
} else {
  // Need to re-encrypt
}
```

#### `getCurrentKeyId(): Promise<string>`

Gets the current KEK identifier.

**Returns:** Current key ID

**Example:**
```typescript
const keyId = await encryptionService.getCurrentKeyId();
```

---

## Testing

Run the test suite:

```bash
npm test -- encryption.service.spec.ts
```

Expected output:
```
PASS  src/encryption/encryption.service.spec.ts
  EncryptionService
    ✓ should be defined
    encrypt
      ✓ should encrypt plaintext successfully
      ✓ should encrypt with encryption context
      ✓ should throw error for empty plaintext
      ✓ should generate unique DEK for each encryption
    decrypt
      ✓ should decrypt encrypted data successfully
      ✓ should decrypt with encryption context
      ✓ should throw error for invalid payload
      ✓ should throw error for tampered ciphertext
      ✓ should throw error for wrong encryption context
    reEncrypt
      ✓ should re-encrypt data successfully
      ✓ should re-encrypt with new context
    canDecrypt
      ✓ should return true for valid encrypted payload
      ✓ should return false for invalid key ID
    getCurrentKeyId
      ✓ should return current key ID
    large data encryption
      ✓ should handle large payloads
    concurrent operations
      ✓ should handle concurrent encryptions
      ✓ should handle concurrent decryptions

Test Suites: 1 passed, 1 total
Tests:       17 passed, 17 total
```

---

## Troubleshooting

### Error: "ENVELOPE_MASTER_KEY is not configured"

**Solution:** Add master key to `.env`:
```env
ENVELOPE_MASTER_KEY="your-master-key-min-32-chars"
```

### Error: "Key ID mismatch"

**Cause:** Trying to decrypt with wrong key

**Solution:** Re-encrypt data with current key:
```typescript
const reEncrypted = await encryptionService.reEncrypt(oldEncrypted);
```

### Error: "AWS KMS provider requires @aws-sdk/client-kms"

**Solution:** Install AWS SDK:
```bash
npm install @aws-sdk/client-kms
```

Then uncomment AWS SDK code in `aws-kms-kek.provider.ts`.

---

## License

This module is part of the NestGeek project.

---

## Support

For questions or issues, please refer to the main project documentation or create an issue in the repository.
