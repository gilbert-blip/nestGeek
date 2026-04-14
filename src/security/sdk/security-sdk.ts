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
  /**
   * Builds a deterministic SHA-256 fingerprint string from request/device metadata.
   */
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

  /**
   * Headers for authenticated read calls (GET profile/articles).
   */
  createReadHeaders(options: {
    token: string;
    fingerprint?: string;
  }): Record<string, string> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${options.token}`,
    };

    if (options.fingerprint) {
      headers['X-Fingerprint'] = options.fingerprint;
    }
    return headers;
  }

  /**
   * Headers for authenticated mutating calls (POST/PATCH/DELETE).
   * Includes anti-replay nonce and timestamp headers.
   */
  createAuthenticatedHeaders(options: {
    token: string;
    fingerprint?: string;
    nonce?: string;
    timestampMs?: number;
  }): Record<string, string> {
    const headers = this.createReadHeaders(options);
    const nonce = options.nonce ?? this.createNonce();
    const timestamp = String(options.timestampMs ?? Date.now());

    headers['X-Request-Nonce'] = nonce;
    headers['X-Request-Timestamp'] = timestamp;

    return headers;
  }
}
