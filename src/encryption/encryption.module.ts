/**
 * @fileoverview Encryption Module - NestJS module for envelope encryption
 * @module encryption
 * @description Configures and exports envelope encryption services with provider selection
 */

import { Module, DynamicModule, Provider } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EncryptionService } from './encryption.service';
import { EncryptionController } from './encryption.controller';
import { IKekProvider, KEK_PROVIDER } from './interfaces/kek-provider.interface';
import { LocalKekProvider } from './providers/local-kek.provider';
import { AwsKmsKekProvider } from './providers/aws-kms-kek.provider';

/**
 * KEK Provider type
 */
export type KekProviderType = 'local' | 'aws-kms' | 'custom';

/**
 * Encryption module options
 * @interface EncryptionModuleOptions
 */
export interface EncryptionModuleOptions {
    /** KEK provider type to use */
    provider?: KekProviderType;
    /** Custom KEK provider class (for 'custom' type) */
    customProvider?: new (...args: any[]) => IKekProvider;
    /** Whether module is global */
    isGlobal?: boolean;
}

/**
 * Encryption Module
 * @class EncryptionModule
 * @description NestJS module providing envelope encryption services
 * 
 * Features:
 * - Swappable KEK providers (local, AWS KMS, custom)
 * - Environment-based configuration
 * - Dependency injection support
 * - Global or scoped module
 * 
 * @example
 * // In app.module.ts - Local provider
 * @Module({
 *   imports: [
 *     EncryptionModule.forRoot({
 *       provider: 'local',
 *       isGlobal: true
 *     })
 *   ]
 * })
 * 
 * @example
 * // In app.module.ts - AWS KMS provider
 * @Module({
 *   imports: [
 *     EncryptionModule.forRoot({
 *       provider: 'aws-kms',
 *       isGlobal: true
 *     })
 *   ]
 * })
 * 
 * @example
 * // In app.module.ts - Custom provider
 * @Module({
 *   imports: [
 *     EncryptionModule.forRoot({
 *       provider: 'custom',
 *       customProvider: MyCustomKekProvider,
 *       isGlobal: true
 *     })
 *   ]
 * })
 */
@Module({})
export class EncryptionModule {
    /**
     * Configures encryption module with root options
     * @param {EncryptionModuleOptions} [options] - Module configuration options
     * @returns {DynamicModule} Configured module
     * 
     * @example
     * EncryptionModule.forRoot({ provider: 'local', isGlobal: true })
     */
    static forRoot(options: EncryptionModuleOptions = {}): DynamicModule {
        const {
            provider = 'local',
            customProvider,
            isGlobal = false,
        } = options;

        // Create KEK provider based on configuration
        const kekProviderFactory: Provider = {
            provide: KEK_PROVIDER,
            useFactory: (configService: ConfigService): IKekProvider => {
                // Check environment variable override
                const envProvider = configService.get<string>('ENVELOPE_KEK_PROVIDER', provider);

                switch (envProvider) {
                    case 'aws-kms':
                        return new AwsKmsKekProvider(configService);

                    case 'local':
                        return new LocalKekProvider(configService);

                    case 'custom':
                        if (!customProvider) {
                            throw new Error('Custom provider class must be provided when using "custom" provider type');
                        }
                        return new customProvider(configService);

                    default:
                        throw new Error(`Unknown KEK provider type: ${envProvider}`);
                }
            },
            inject: [ConfigService],
        };

        return {
            module: EncryptionModule,
            global: isGlobal,
            imports: [ConfigModule],
            controllers: [EncryptionController],
            providers: [
                kekProviderFactory,
                EncryptionService,
            ],
            exports: [
                EncryptionService,
                KEK_PROVIDER,
            ],
        };
    }

    /**
     * Configures encryption module for async root options
     * @param {EncryptionModuleOptions} [options] - Module configuration options
     * @returns {DynamicModule} Configured module
     * 
     * Use this when you need to load configuration asynchronously
     * 
     * @example
     * EncryptionModule.forRootAsync({
     *   imports: [ConfigModule],
     *   useFactory: async (configService: ConfigService) => ({
     *     provider: configService.get('KEK_PROVIDER') as KekProviderType,
     *     isGlobal: true
     *   }),
     *   inject: [ConfigService]
     * })
     */
    static forRootAsync(options: {
        imports?: any[];
        useFactory: (...args: any[]) => Promise<EncryptionModuleOptions> | EncryptionModuleOptions;
        inject?: any[];
    }): DynamicModule {
        return {
            module: EncryptionModule,
            global: true,
            imports: [...(options.imports || []), ConfigModule],
            controllers: [EncryptionController],
            providers: [
                {
                    provide: 'ENCRYPTION_OPTIONS',
                    useFactory: options.useFactory,
                    inject: options.inject || [],
                },
                {
                    provide: KEK_PROVIDER,
                    useFactory: async (
                        configService: ConfigService,
                        moduleOptions: EncryptionModuleOptions,
                    ): Promise<IKekProvider> => {
                        const provider = moduleOptions.provider || 'local';

                        switch (provider) {
                            case 'aws-kms':
                                return new AwsKmsKekProvider(configService);

                            case 'local':
                                return new LocalKekProvider(configService);

                            case 'custom':
                                if (!moduleOptions.customProvider) {
                                    throw new Error('Custom provider class must be provided');
                                }
                                return new moduleOptions.customProvider(configService);

                            default:
                                throw new Error(`Unknown KEK provider type: ${provider}`);
                        }
                    },
                    inject: [ConfigService, 'ENCRYPTION_OPTIONS'],
                },
                EncryptionService,
            ],
            exports: [
                EncryptionService,
                KEK_PROVIDER,
            ],
        };
    }
}
