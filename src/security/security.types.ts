import { TrustTier } from './guards/tiered-security.guard';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  firstName: string;
  lastName: string;
  tier: TrustTier;
  roles: string[];
  scopes: string[];
  fingerprint?: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  tier: TrustTier;
  roles: string[];
  scopes: string[];
  fingerprint?: string;
}
