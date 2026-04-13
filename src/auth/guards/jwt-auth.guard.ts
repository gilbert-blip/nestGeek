import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { FingerprintService } from '../../security/fingerprint.service';
import { JweService } from '../../security/jwe.service';
import { AuthenticatedUser, AuthTokenPayload } from '../../security/security.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly jweService: JweService,
    private readonly fingerprintService: FingerprintService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }

    const payload = await this.decodeToken(token);
    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('Token expired');
    }

    const currentFingerprint = this.fingerprintService.resolveRequestFingerprint(request);
    if (payload.fingerprint && !this.fingerprintService.validate(payload.fingerprint, currentFingerprint)) {
      throw new UnauthorizedException('Fingerprint validation failed');
    }

    request.user = {
      id: payload.sub,
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      tier: payload.tier,
      roles: payload.roles,
      scopes: payload.scopes,
      fingerprint: payload.fingerprint,
    };

    return true;
  }

  private extractBearerToken(request: Request): string | null {
    const header = request.headers.authorization;
    if (!header) {
      return null;
    }

    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return null;
    }

    return token;
  }

  private async decodeToken(token: string): Promise<AuthTokenPayload> {
    try {
      if (this.jweService.isValidJwe(token)) {
        return await this.jweService.decrypt(token);
      }

      return this.jwtService.verify<AuthTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
