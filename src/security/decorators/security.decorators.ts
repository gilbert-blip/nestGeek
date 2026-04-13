/**
 * @fileoverview Security Decorators for Tiered Access Control
 * @module security/decorators
 * @description Custom decorators for applying trust tiers, roles, and scopes
 */

import { SetMetadata, applyDecorators, UseGuards } from '@nestjs/common';
import { TieredSecurityGuard, TrustTier } from '../guards/tiered-security.guard';

export { TrustTier };

/**
 * Metadata keys
 */
export const TRUST_TIER_KEY = 'trustTier';
export const REQUIRED_ROLES_KEY = 'requiredRoles';
export const REQUIRED_SCOPES_KEY = 'requiredScopes';

/**
 * Sets the required trust tier for an endpoint
 * @param {TrustTier} tier - Required trust tier
 * @returns {MethodDecorator & ClassDecorator} Decorator
 * @example
 * @RequireTrustTier(TrustTier.ADMIN)
 * async adminOnly() { ... }
 */
export const RequireTrustTier = (tier: TrustTier) => SetMetadata(TRUST_TIER_KEY, tier);

/**
 * Sets the required roles for an endpoint
 * @param {...string[]} roles - Required roles
 * @returns {MethodDecorator & ClassDecorator} Decorator
 * @example
 * @Roles('admin', 'moderator')
 * async adminOrMod() { ... }
 */
export const Roles = (...roles: string[]) => SetMetadata(REQUIRED_ROLES_KEY, roles);

/**
 * Sets the required scopes for an endpoint
 * @param {...string[]} scopes - Required scopes
 * @returns {MethodDecorator & ClassDecorator} Decorator
 * @example
 * @Scopes('write:articles', 'publish')
 * async publishArticle() { ... }
 */
export const Scopes = (...scopes: string[]) => SetMetadata(REQUIRED_SCOPES_KEY, scopes);

/**
 * Combined security decorator with tier, roles, and scopes
 * @param {Object} options - Security options
 * @param {TrustTier} options.tier - Required trust tier
 * @param {string[]} [options.roles] - Required roles
 * @param {string[]} [options.scopes] - Required scopes
 * @returns {MethodDecorator & ClassDecorator} Combined decorator
 * @example
 * @Secure({ tier: TrustTier.PRIVILEGED, roles: ['editor'], scopes: ['write:all'] })
 * async sensitiveOperation() { ... }
 */
export const Secure = (options: {
  tier: TrustTier;
  roles?: string[];
  scopes?: string[];
}) => {
  const decorators = [UseGuards(TieredSecurityGuard), RequireTrustTier(options.tier)];
  
  if (options.roles) {
    decorators.push(Roles(...options.roles));
  }
  
  if (options.scopes) {
    decorators.push(Scopes(...options.scopes));
  }
  
  return applyDecorators(...decorators);
};

/**
 * Public endpoint decorator (no authentication required)
 * @returns {MethodDecorator & ClassDecorator} Decorator
 * @example
 * @Public()
 * async publicEndpoint() { ... }
 */
export const Public = () => RequireTrustTier(TrustTier.PUBLIC);

/**
 * Authenticated endpoint decorator
 * @returns {MethodDecorator & ClassDecorator} Decorator
 * @example
 * @Authenticated()
 * async loginRequired() { ... }
 */
export const Authenticated = () => RequireTrustTier(TrustTier.AUTHENTICATED);

/**
 * Privileged endpoint decorator
 * @returns {MethodDecorator & ClassDecorator} Decorator
 * @example
 * @Privileged()
 * async elevatedAccess() { ... }
 */
export const Privileged = () => RequireTrustTier(TrustTier.PRIVILEGED);

/**
 * Admin endpoint decorator
 * @returns {MethodDecorator & ClassDecorator} Decorator
 * @example
 * @AdminOnly()
 * async adminOperation() { ... }
 */
export const AdminOnly = () => RequireTrustTier(TrustTier.ADMIN);
