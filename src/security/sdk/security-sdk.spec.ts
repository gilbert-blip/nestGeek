import { SecuritySdk } from './security-sdk';

describe('SecuritySdk', () => {
  let sdk: SecuritySdk;

  beforeEach(() => {
    sdk = new SecuritySdk();
  });

  it('creates deterministic fingerprints and UUID nonces', () => {
    const fingerprint = sdk.createFingerprint({ userAgent: 'cli/1.0.0', platform: 'darwin' });
    expect(fingerprint).toHaveLength(64);
    expect(sdk.createNonce()).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('creates authenticated headers', () => {
    const headers = sdk.createAuthenticatedHeaders({
      token: 'token',
      fingerprint: 'fp',
      nonce: 'nonce',
      timestampMs: 1776073280820,
    });

    expect(headers).toEqual({
      Authorization: 'Bearer token',
      'X-Fingerprint': 'fp',
      'X-Request-Nonce': 'nonce',
      'X-Request-Timestamp': '1776073280820',
    });
  });
});
