import { createHash, randomUUID } from 'crypto';
import * as os from 'os';

export interface FingerprintOptions {
  /** Override machine id (default: env NESTGEEK_DEVICE_ID or random persisted by caller) */
  deviceId?: string;
}

/**
 * Produces a stable string for X-Fingerprint from Node (hostname + platform + device id).
 * Send the same value on login and subsequent requests so it matches the JWE claim.
 */
export function createNodeFingerprint(options?: FingerprintOptions): string {
  const device =
    options?.deviceId?.trim() ||
    process.env.NESTGEEK_DEVICE_ID?.trim() ||
    randomUUID();
  const raw = `${os.hostname()}|${os.platform()}|${os.arch()}|${device}`;
  return createHash('sha256').update(raw).digest('hex');
}

export function replayHeaders(): { 'X-Request-Nonce': string; 'X-Request-Timestamp': string } {
  return {
    'X-Request-Nonce': randomUUID(),
    'X-Request-Timestamp': String(Date.now()),
  };
}
