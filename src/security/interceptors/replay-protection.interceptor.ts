import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable } from 'rxjs';
import { ReplayProtectionService } from '../replay.service';

/**
 * Replay protection for mutating requests once a user context exists (after tiered/JWE auth).
 * Skips GET/HEAD/OPTIONS, /auth/register, and /auth/login.
 */
@Injectable()
export class ReplayProtectionInterceptor implements NestInterceptor {
  private readonly enabled: boolean;
  private readonly maxSkewMs: number;

  constructor(
    private readonly replayProtectionService: ReplayProtectionService,
    private readonly config: ConfigService,
  ) {
    this.enabled = this.config.get<string>('REPLAY_PROTECTION_ENABLED', 'true') !== 'false';
    this.maxSkewMs = this.config.get<number>('REPLAY_MAX_TIMESTAMP_SKEW_MS', 300_000);
  }

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    if (!this.enabled) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<{
      method: string;
      path: string;
      originalUrl?: string;
      url?: string;
      headers: Record<string, string | string[] | undefined>;
      user?: { id?: string; userId?: string };
      ip?: string;
    }>();

    const method = request.method.toUpperCase();
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      return next.handle();
    }

    const path = (request.originalUrl ?? request.url ?? '').split('?')[0];
    if (path === '/auth/register' || path === '/auth/login') {
      return next.handle();
    }

    const uid = request.user?.id ?? request.user?.userId;
    if (!uid) {
      return next.handle();
    }

    const nonceRaw = request.headers['x-request-nonce'];
    const tsRaw = request.headers['x-request-timestamp'];
    const nonce = (Array.isArray(nonceRaw) ? nonceRaw[0] : nonceRaw)?.trim();
    const ts = (Array.isArray(tsRaw) ? tsRaw[0] : tsRaw)?.trim();

    if (!nonce || !ts) {
      throw new BadRequestException(
        'Anti-replay headers required: X-Request-Nonce, X-Request-Timestamp (unix ms)',
      );
    }

    const tsNum = parseInt(ts, 10);
    if (Number.isNaN(tsNum) || Math.abs(Date.now() - tsNum) > this.maxSkewMs) {
      throw new BadRequestException('Invalid or stale X-Request-Timestamp');
    }

    const ok = await this.replayProtectionService.validateNonce(nonce, uid, path || request.path);
    if (!ok) {
      throw new ForbiddenException('Replay attack detected');
    }

    return next.handle();
  }
}
