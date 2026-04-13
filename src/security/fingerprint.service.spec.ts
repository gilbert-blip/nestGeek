import { FingerprintService } from './fingerprint.service';

describe('FingerprintService', () => {
  const configService = {
    get: jest.fn((key: string, fallback?: unknown) => fallback),
  };

  let service: FingerprintService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new FingerprintService(configService as any);
  });

  it('generates a deterministic fingerprint from a request', () => {
    const request = {
      headers: {
        'user-agent': 'jest',
        'accept-language': 'en-IN',
        'x-timezone': 'Asia/Kolkata',
        'accept-encoding': 'gzip',
        'sec-ch-ua-platform': 'macOS',
      },
      ip: '127.0.0.1',
      socket: { remoteAddress: '127.0.0.1' },
    } as any;

    const first = service.generate(request);
    const second = service.generate(request);

    expect(first.hash).toBe(second.hash);
    expect(first.confidence).toBeGreaterThan(0);
  });

  it('validates and resolves request fingerprints', () => {
    expect(service.validate('abc', 'abc')).toBe(true);
    expect(service.resolveRequestFingerprint({ headers: { 'x-fingerprint': 'provided' } } as any)).toBe('provided');
  });
});
