/**
 * @fileoverview Integration tests for Tiered Security Guard
 * @module security/guards/integration-tests
 * @description Tests complete security flow with JWE, fingerprints, and tier validation
 */

import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TieredSecurityGuard, TrustTier } from './tiered-security.guard';
import { JweService } from '../jwe.service';
import { FingerprintService } from '../fingerprint.service';
import { AuthTokenPayload } from '../security.types';

describe('TieredSecurityGuard Integration Tests', () => {
  let guard: TieredSecurityGuard;
  let jweService: JweService;
  let fingerprintService: FingerprintService;
  let reflector: Reflector;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              JWE_SECRET_KEY: 'test-secret-key-must-be-32-chars-long-for-aes256',
              JWE_ALGORITHM: 'A256GCM',
              JWE_KEY_WRAP_ALG: 'A256KW',
              FINGERPRINT_SALT: 'test-fingerprint-salt-16chars',
            }),
          ],
        }),
      ],
      providers: [
        TieredSecurityGuard,
        JweService,
        FingerprintService,
        Reflector,
      ],
    }).compile();

    guard = module.get<TieredSecurityGuard>(TieredSecurityGuard);
    jweService = module.get<JweService>(JweService);
    fingerprintService = module.get<FingerprintService>(FingerprintService);
    reflector = module.get<Reflector>(Reflector);
  });

  const createPayload = (overrides: Partial<AuthTokenPayload> = {}): AuthTokenPayload => ({
    sub: 'user-123',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    tier: TrustTier.AUTHENTICATED,
    roles: ['user'],
    scopes: [],
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...overrides,
  });

  const createContext = (
    req: any,
    tier?: TrustTier,
    roles?: string[],
    scopes?: string[]
  ): ExecutionContext => {
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;

    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: unknown) => {
      if (key === 'trustTier') return tier;
      if (key === 'requiredRoles') return roles || [];
      if (key === 'requiredScopes') return scopes || [];
      return undefined;
    });

    return context;
  };

  describe('Public Routes', () => {
    it('should allow access to public routes without authentication', async () => {
      const req = { headers: {}, method: 'GET' };
      const context = createContext(req, TrustTier.PUBLIC);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should allow access when no tier is specified (defaults to public)', async () => {
      const req = { headers: {}, method: 'GET' };
      const context = createContext(req, undefined);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });
  });

  describe('Authenticated Routes', () => {
    it('should reject requests without Bearer token', async () => {
      const req = { headers: {}, method: 'GET' };
      const context = createContext(req, TrustTier.AUTHENTICATED);

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
      await expect(guard.canActivate(context)).rejects.toThrow('Bearer token required');
    });

    it('should reject requests with invalid JWE token', async () => {
      const req = { headers: { authorization: 'Bearer invalid-token' }, method: 'GET' };
      const context = createContext(req, TrustTier.AUTHENTICATED);

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
      await expect(guard.canActivate(context)).rejects.toThrow('Invalid or expired token');
    });

    it('should allow valid authenticated requests', async () => {
      const payload = createPayload();
      const token = await jweService.encrypt(payload);
      const req: any = { headers: { authorization: `Bearer ${token}` }, method: 'GET' };
      const context = createContext(req, TrustTier.AUTHENTICATED);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
      expect(req.user).toBeDefined();
      expect(req.user.userId).toBe('user-123');
    });
  });
});

  describe('Tier Hierarchy', () => {
    it('should allow ADMIN user to access AUTHENTICATED endpoint', async () => {
      const payload = createPayload({
        sub: 'admin-123',
        email: 'admin@example.com',
        tier: TrustTier.ADMIN,
        roles: ['admin'],
      });
      const token = await jweService.encrypt(payload);
      const req = { headers: { authorization: `Bearer ${token}` } };
      const context = createContext(req, TrustTier.AUTHENTICATED);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should reject AUTHENTICATED user from ADMIN endpoint', async () => {
      const payload = createPayload({ tier: TrustTier.AUTHENTICATED });
      const token = await jweService.encrypt(payload);
      const req = { headers: { authorization: `Bearer ${token}` } };
      const context = createContext(req, TrustTier.ADMIN);

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('Role-Based Access Control', () => {
    it('should allow user with required role', async () => {
      const payload = createPayload({ roles: ['editor', 'user'] });
      const token = await jweService.encrypt(payload);
      const req = { headers: { authorization: `Bearer ${token}` } };
      const context = createContext(req, TrustTier.AUTHENTICATED, ['editor']);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should reject user without required role', async () => {
      const payload = createPayload({ roles: ['user'] });
      const token = await jweService.encrypt(payload);
      const req = { headers: { authorization: `Bearer ${token}` } };
      const context = createContext(req, TrustTier.AUTHENTICATED, ['admin']);

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('Fingerprint Validation', () => {
    it('should allow request with matching fingerprint', async () => {
      const fingerprint = 'test-fingerprint-hash';
      const payload = createPayload({ fingerprint });
      const token = await jweService.encrypt(payload);
      const req = {
        headers: { authorization: `Bearer ${token}` },
      };
      const context = createContext(req, TrustTier.AUTHENTICATED);

      jest.spyOn(fingerprintService, 'resolveRequestFingerprint').mockReturnValue(fingerprint);
      jest.spyOn(fingerprintService, 'validate').mockReturnValue(true);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should reject request with mismatched fingerprint', async () => {
      const tokenFingerprint = 'original-fingerprint';
      const requestFingerprint = 'different-fingerprint';
      const payload = createPayload({ fingerprint: tokenFingerprint });
      const token = await jweService.encrypt(payload);
      const req = {
        headers: { authorization: `Bearer ${token}` },
      };
      const context = createContext(req, TrustTier.AUTHENTICATED);

      jest.spyOn(fingerprintService, 'resolveRequestFingerprint').mockReturnValue(requestFingerprint);
      jest.spyOn(fingerprintService, 'validate').mockReturnValue(false);

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });
  });
});
