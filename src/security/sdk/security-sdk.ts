import { createHash, randomUUID } from 'crypto';

export interface FingerprintInput {
  userAgent: string;
  ip?: string;
  language?: string;
  timezone?: string;
  encoding?: string;
  platform?: string;
  screenResolution?: string;
}

export class SecuritySdk {
  createFingerprint(input: FingerprintInput): string {
    const normalized = {
      userAgent: input.userAgent,
      ip: input.ip ?? 'unknown',
      language: input.language ?? 'unknown',
      timezone: input.timezone ?? 'unknown',
      encoding: input.encoding ?? 'unknown',
      platform: input.platform ?? 'unknown',
      screenResolution: input.screenResolution ?? 'unknown',
    };

    return createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
  }

  createNonce(): string {
    return randomUUID();
  }

  createAuthenticatedHeaders(options: {
    token: string;
    fingerprint?: string;
    nonce?: string;
  }): Record<string, string> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${options.token}`,
    };

    if (options.fingerprint) {
      headers['X-Fingerprint'] = options.fingerprint;
    }

    if (options.nonce) {
      headers['X-Nonce'] = options.nonce;
    }

    return headers;
  }
}
