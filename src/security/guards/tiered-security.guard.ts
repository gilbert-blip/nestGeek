/**
 * @fileoverview Tiered Security Guard — JWE auth, trust tiers, optional fingerprint binding
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { JweService } from '../jwe.service';
import { FingerprintService } from '../fingerprint.service';

export enum TrustTier {
  PUBLIC = 'public',
  AUTHENTICATED = 'authenticated',
  PRIVILEGED = 'privileged',
  ADMIN = 'admin',
}

export const TRUST_TIER_KEY = 'trustTier';
export const REQUIRED_ROLES_KEY = 'requiredRoles';
export const REQUIRED_SCOPES_KEY = 'requiredScopes';

export interface SecurityContext {
  userId: string;
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  roles: string[];
  scopes: string[];
  tier: TrustTier;
  fingerprint?: string;
  nonce?: string;
}

@Injectable()
export class TieredSecurityGuard implements CanActivate {
  private readonly logger = new Logger(TieredSecurityGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly jwe: JweService,
    private readonly fingerprint: FingerprintService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: SecurityContext }>();

    const requiredTier = this.reflector.getAllAndOverride<TrustTier>(TRUST_TIER_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(REQUIRED_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? [];

    const requiredScopes = this.reflector.getAllAndOverride<string[]>(REQUIRED_SCOPES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? [];

    if (!requiredTier || requiredTier === TrustTier.PUBLIC) {
      return true;
    }

    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer token required');
    }

    const token = authHeader.slice(7).trim();
    let payload;
    try {
      payload = await this.jwe.decrypt(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    if (payload.exp * 1000 < Date.now()) {
      throw new UnauthorizedException('Token expired');
    }

    const tier = payload.tier as TrustTier;
    if (!Object.values(TrustTier).includes(tier)) {
      throw new UnauthorizedException('Invalid token claims');
    }

    const roles = payload.roles ?? ['user'];
    const scopes = payload.scopes ?? [];

    request.user = {
      userId: payload.sub,
      id: payload.sub,
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      tier,
      roles,
      scopes,
      fingerprint: payload.fingerprint,
    };

    if (payload.fingerprint) {
      const current = this.fingerprint.resolveRequestFingerprint(request);
      if (!this.fingerprint.validate(payload.fingerprint, current)) {
        this.logger.warn(`Fingerprint validation failed for user ${payload.sub}`);
        throw new ForbiddenException('Fingerprint validation failed');
      }
    }

    if (!this.validateTier(tier, requiredTier)) {
      this.logger.warn(`Tier mismatch: user has ${tier}, needs ${requiredTier}`);
      throw new ForbiddenException(`Required tier: ${requiredTier}`);
    }

    if (requiredRoles.length > 0 && !this.validateRoles(roles, requiredRoles)) {
      this.logger.warn(`Role mismatch: user has [${roles.join(',')}], needs [${requiredRoles.join(',')}]`);
      throw new ForbiddenException(`Required roles: ${requiredRoles.join(', ')}`);
    }

    if (requiredScopes.length > 0 && !this.validateScopes(scopes, requiredScopes)) {
      this.logger.warn(`Scope mismatch: user has [${scopes.join(',')}], needs [${requiredScopes.join(',')}]`);
      throw new ForbiddenException(`Required scopes: ${requiredScopes.join(', ')}`);
    }

    this.logger.debug(`Access granted to ${payload.sub} for tier ${requiredTier}`);
    return true;
  }

  private validateTier(userTier: TrustTier, requiredTier: TrustTier): boolean {
    const tierHierarchy: Record<TrustTier, number> = {
      [TrustTier.PUBLIC]: 0,
      [TrustTier.AUTHENTICATED]: 1,
      [TrustTier.PRIVILEGED]: 2,
      [TrustTier.ADMIN]: 3,
    };
    return tierHierarchy[userTier] >= tierHierarchy[requiredTier];
  }

  private validateRoles(userRoles: string[], requiredRoles: string[]): boolean {
    return requiredRoles.some((role) => userRoles.includes(role));
  }

  private validateScopes(userScopes: string[], requiredScopes: string[]): boolean {
    return requiredScopes.every((scope) => userScopes.includes(scope));
  }
}
