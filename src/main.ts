import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
/** @see {@link ./docs/swagger-authorization-and-modules.guide} Swagger QA steps and module checklist (JSDoc). */
import { JsonApiInterceptor } from './common/interceptors/json-api.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

/**
 * Bootstrap function to start the application
 * @async
 * @function bootstrap
 * @returns {Promise<void>}
 */
async function bootstrap() {
  const logger = new Logger('Bootstrap');
  
  const app = await NestFactory.create(AppModule);
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Security Headers with Helmet
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    referrerPolicy: { policy: 'same-origin' },
  }));

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global interceptors
  app.useGlobalInterceptors(new JsonApiInterceptor());

  // Global exception filters
  app.useGlobalFilters(new HttpExceptionFilter());

  // Enable CORS
  app.enableCors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('NestJS JSON:API Blog')
    .setDescription(
      'NestJS REST API with JWT authentication and JSON:API specification',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWE',
        description: 'JWE from POST /auth/login. Mutating requests need X-Request-Nonce + X-Request-Timestamp.',
      },
      'JWT-auth'
    )
    .addApiKey(
      {
        type: 'apiKey',
        in: 'header',
        name: 'X-Fingerprint',
        description:
          'Stable client fingerprint. If set at login, send the same value on later requests (binding is checked against the JWE).',
      },
      'fingerprint',
    )
    .addApiKey(
      {
        type: 'apiKey',
        in: 'header',
        name: 'X-Request-Nonce',
        description: 'Unique per mutating request (e.g. UUID). Required with X-Request-Timestamp on POST/PATCH/DELETE when authenticated.',
      },
      'requestNonce',
    )
    .addApiKey(
      {
        type: 'apiKey',
        in: 'header',
        name: 'X-Request-Timestamp',
        description: 'Unix time in milliseconds; must be within REPLAY_MAX_TIMESTAMP_SKEW_MS (default 300000) of server time.',
      },
      'requestTimestamp',
    )
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management')
    .addTag('articles', 'Article management')
    .addTag('security', 'Security features')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  
  // Custom Swagger UI options
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      filter: true,
      showRequestDuration: true,
    },
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Enterprise API Documentation',
  });

  // Start server
  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  logger.log(`Application running on: http://localhost:${port}`);
  logger.log(`Swagger documentation: http://localhost:${port}/api`);
  logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
}

bootstrap();
