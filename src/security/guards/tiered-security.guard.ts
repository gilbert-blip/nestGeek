/**
 * @fileoverview Tiered Security Guard for Role-Based and Scope-Based Access Control
 * @module security/guards/tiered
 * @description Implements multi-tier security model: public, authenticated, privileged, admin
 */

import { 
  Injectable, 
  CanActivate, 
  ExecutionContext, 
  ForbiddenException, 
  Logger 
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';

/**
 * Trust tier enum
 * @enum {string} TrustTier
 */
export enum TrustTier {
  /** No authentication required */
  PUBLIC = 'public',
  /** Requires valid authentication */
  AUTHENTICATED = 'authenticated',
  /** Requires elevated privileges */
  PRIVILEGED = 'privileged',
  /** Requires admin access */
  ADMIN = 'admin'
}

/**
 * Metadata keys for reflector
 */
export const TRUST_TIER_KEY = 'trustTier';
export const REQUIRED_ROLES_KEY = 'requiredRoles';
export const REQUIRED_SCOPES_KEY = 'requiredScopes';

/**
 * Interface for user with security context
 * @interface SecurityContext
 */
export interface SecurityContext {
  /** User ID */
  userId: string;
  /** User roles */
  roles: string[];
  /** Granted scopes */
  scopes: string[];
  /** Trust tier level */
  tier: TrustTier;
  /** Fingerprint hash */
  fingerprint?: string;
  /** Session nonce */
  nonce?: string;
}

/**
 * Tiered Security Guard
 * @class TieredSecurityGuard
 * @implements {CanActivate}
 * @description Validates trust tier, roles, and scopes for endpoint access
 * @example
 * @UseGuards(TieredSecurityGuard)
 * @TrustTier(TrustTier.ADMIN)
 * @Roles('admin', 'superadmin')
 * @Scopes('admin:access', 'write:all')
 * async adminEndpoint() { ... }
 */
@Injectable()
export class TieredSecurityGuard implements CanActivate {
  private readonly logger = new Logger(TieredSecurityGuard.name);

  /**
   * Creates an instance of TieredSecurityGuard
   * @param {Reflector} reflector - NestJS reflector for metadata
   * @constructor
   */
  constructor(private readonly reflector: Reflector) {}

  /**
   * Determines if request can activate the handler
   * @param {ExecutionContext} context - Execution context
   * @returns {boolean | Promise<boolean>} True if access granted
   * @throws {ForbiddenException} If access is denied
   * @example
   * // Automatically called by NestJS when guard is applied
   */
  canActivate(context: ExecutionContext): boolean | Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user: SecurityContext }>();
    const user = request.user;

    // Get required metadata
    const requiredTier = this.reflector.getAllAndOverride<TrustTier>(TRUST_TIER_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(REQUIRED_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) || [];

    const requiredScopes = this.reflector.getAllAndOverride<string[]>(REQUIRED_SCOPES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) || [];

    // Public tier allows all
    if (!requiredTier || requiredTier === TrustTier.PUBLIC) {
      return true;
    }

    // Check authentication
    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Validate trust tier
    if (!this.validateTier(user.tier, requiredTier)) {
      this.logger.warn(`Tier mismatch: user has ${user.tier}, needs ${requiredTier}`);
      throw new ForbiddenException(`Required tier: ${requiredTier}`);
    }

    // Validate roles
    if (requiredRoles.length > 0 && !this.validateRoles(user.roles, requiredRoles)) {
      this.logger.warn(`Role mismatch: user has [${user.roles.join(',')}], needs [${requiredRoles.join(',')}]`);
      throw new ForbiddenException(`Required roles: ${requiredRoles.join(', ')}`);
    }

    // Validate scopes
    if (requiredScopes.length > 0 && !this.validateScopes(user.scopes, requiredScopes)) {
      this.logger.warn(`Scope mismatch: user has [${user.scopes.join(',')}], needs [${requiredScopes.join(',')}]`);
      throw new ForbiddenException(`Required scopes: ${requiredScopes.join(', ')}`);
    }

    this.logger.debug(`Access granted to ${user.userId} for tier ${requiredTier}`);
    return true;
  }

  /**
   * Validates if user's tier meets required tier
   * @private
   * @param {TrustTier} userTier - User's current tier
   * @param {TrustTier} requiredTier - Required tier for access
   * @returns {boolean} True if tier requirement is met
   * @example
   * validateTier('admin', 'authenticated'); // true (admin > authenticated)
   * validateTier('authenticated', 'privileged'); // false
   */
  private validateTier(userTier: TrustTier, requiredTier: TrustTier): boolean {
    const tierHierarchy: Record<TrustTier, number> = {
      [TrustTier.PUBLIC]: 0,
      [TrustTier.AUTHENTICATED]: 1,
      [TrustTier.PRIVILEGED]: 2,
      [TrustTier.ADMIN]: 3
    };

    return tierHierarchy[userTier] >= tierHierarchy[requiredTier];
  }

  /**
   * Validates if user has any of the required roles
   * @private
   * @param {string[]} userRoles - User's roles
   * @param {string[]} requiredRoles - Required roles
   * @returns {boolean} True if user has at least one required role
   * @example
   * validateRoles(['user', 'editor'], ['admin', 'editor']); // true (has 'editor')
   */
  private validateRoles(userRoles: string[], requiredRoles: string[]): boolean {
    return requiredRoles.some(role => userRoles.includes(role));
  }

  /**
   * Validates if user has all required scopes
   * @private
   * @param {string[]} userScopes - User's granted scopes
   * @param {string[]} requiredScopes - Required scopes
   * @returns {boolean} True if user has all required scopes
   * @example
   * validateScopes(['read', 'write'], ['read']); // true
   * validateScopes(['read'], ['read', 'admin']); // false
   */
  private validateScopes(userScopes: string[], requiredScopes: string[]): boolean {
    return requiredScopes.every(scope => userScopes.includes(scope));
  }
}
