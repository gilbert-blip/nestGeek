/**
 * @fileoverview Security Module - Aggregates all security features
 * @module security
 * @description Central security module for the application
 */

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { JweService } from './jwe.service';
import { ReplayProtectionService } from './replay.service';
import { FingerprintService } from './fingerprint.service';
import { TieredSecurityGuard } from './guards/tiered-security.guard';

/**
 * Security Module
 * @module SecurityModule
 * @description Configures and exports all security services and guards
 */
@Module({
  imports: [ConfigModule],
  providers: [
    JweService,
    ReplayProtectionService,
    FingerprintService,
    TieredSecurityGuard,
  ],
  exports: [
    JweService,
    ReplayProtectionService,
    FingerprintService,
    TieredSecurityGuard,
  ],
})
export class SecurityModule {}
