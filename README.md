# NestJS JSON:API Blog API

A production-ready NestJS REST API with JWT authentication, Prisma ORM, MySQL 8 database, and JSON:API specification compliance.

## Features

- **JWT Authentication**: Secure authentication with access tokens
- **JSON:API Specification**: Full compliance with JSON:API v1.0
- **Prisma ORM**: Type-safe database access with MySQL 8
- **Swagger Documentation**: Auto-generated API documentation
- **Rate Limiting**: Built-in protection against abuse
- **Replay Protection**: Nonce-based protection on authenticated write endpoints
- **Fingerprint Binding**: Bearer tokens are bound to a stable client fingerprint
- **JWE Bearer Tokens**: Login returns encrypted bearer tokens using `jose`
- **Memcached Support**: Distributed cache support via `MEMCACHED_SERVERS`
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Standardized error responses

## Tech Stack

- **Framework**: NestJS
- **Language**: TypeScript
- **Database**: MySQL 8
- **ORM**: Prisma
- **Authentication**: JWT (JSON Web Tokens)
- **Token Security**: JWE (JSON Web Encryption) via `jose`
- **Documentation**: Swagger/OpenAPI
- **Validation**: class-validator, class-transformer

## Quick Start

### Prerequisites

- Node.js (v18 or higher)
- MySQL 8
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd nestgeek
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` file with your configuration:
   ```env
   # Database
   DATABASE_URL="mysql://username:password@localhost:3306/nestgeek?schema=public"

   # JWT
   JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
   JWT_EXPIRES_IN="7d"

   # Application
   PORT=3000
   NODE_ENV=development

   # Rate Limiting
   THROTTLE_TTL=60
   THROTTLE_LIMIT=10

   # Memcached
   MEMCACHED_SERVERS=127.0.0.1:11211

   # Replay / Fingerprint
   REPLAY_NONCE_TTL=300000
   FINGERPRINT_SALT="change-me"
   ```

4. **Set up the database**
   ```bash
   # Create database in MySQL
   mysql -u root -p
   CREATE DATABASE nestgeek;

   # Run Prisma migrations
   npm run prisma:migrate

   # Generate Prisma client
   npm run prisma:generate

   # Seed the database with sample data
   npm run prisma:seed
   ```

5. **Start the application**
   ```bash
   # Development mode
   npm run start:dev

   # Production mode
   npm run build
   npm run start:prod
   ```

6. **Access the API**
   - API Base URL: `http://localhost:3000`
   - Swagger Documentation: `http://localhost:3000/api`

## API Endpoints

### Authentication

All endpoints except authentication require a valid JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

Authenticated `POST`, `PATCH`, and `DELETE` requests also require a unique nonce header:
```
X-Nonce: <uuid-per-request>
```

`X-Fingerprint` is optional. If you send it during login, reuse the same value on later authenticated requests:
```
X-Fingerprint: <stable-client-fingerprint>
```

#### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "data": {
    "type": "users",
    "attributes": {
      "email": "user@example.com",
      "password": "password123",
      "firstName": "John",
      "lastName": "Doe"
    }
  }
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "data": {
    "type": "users",
    "attributes": {
      "email": "user@example.com",
      "password": "password123"
    }
  }
}
```

#### Get Profile
```http
GET /auth/profile
Authorization: Bearer <token>
```

### Articles

All article endpoints require authentication.

#### Create Article
```http
POST /articles
Authorization: Bearer <token>
Content-Type: application/json

{
  "data": {
    "type": "articles",
    "attributes": {
      "title": "My Article",
      "content": "Article content...",
      "published": true
    }
  }
}
```

#### Get Articles (with pagination)
```http
GET /articles?page[offset]=0&page[limit]=10&published=true
Authorization: Bearer <token>
```

#### Get Single Article
```http
GET /articles/{id}
Authorization: Bearer <token>
```

#### Update Article
```http
PATCH /articles/{id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "data": {
    "type": "articles",
    "id": "{id}",
    "attributes": {
      "title": "Updated Title"
    }
  }
}
```

#### Delete Article
```http
DELETE /articles/{id}
Authorization: Bearer <token>
```

## JSON:API Response Format

All responses follow the JSON:API specification:

### Success Response Example
```json
{
  "links": {
    "self": "http://localhost:3000/articles?page[offset]=0&page[limit]=10",
    "next": "http://localhost:3000/articles?page[offset]=1&page[limit]=10",
    "last": "http://localhost:3000/articles?page[offset]=5&page[limit]=10"
  },
  "data": [{
    "type": "articles",
    "id": "1",
    "attributes": {
      "title": "Getting Started with NestJS",
      "content": "NestJS is a progressive Node.js framework...",
      "published": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    },
    "relationships": {
      "author": {
        "data": { "type": "users", "id": "1" },
        "links": {
          "self": "/articles/1/relationships/author",
          "related": "/articles/1/author"
        }
      }
    },
    "links": {
      "self": "/articles/1"
    }
  }],
  "included": [{
    "type": "users",
    "id": "1",
    "attributes": {
      "email": "john.doe@example.com",
      "firstName": "John",
      "lastName": "Doe"
    },
    "links": {
      "self": "/users/1"
    }
  }],
  "meta": {
    "total": 50,
    "page": 0,
    "limit": 10
  }
}
```

### Error Response Example

## SDK / CLI Security Helpers

The project includes a small Node helper in [src/security/sdk/security-sdk.ts](/Users/sgilbert/Desktop/nestGeek/src/security/sdk/security-sdk.ts) for API clients and CLI tools.

Example:

```ts
import { SecuritySdk } from './src/security/sdk/security-sdk';

const sdk = new SecuritySdk();
const fingerprint = sdk.createFingerprint({
  userAgent: 'my-cli/1.0.0',
  platform: process.platform,
  timezone: 'Asia/Kolkata',
});

const headers = sdk.createAuthenticatedHeaders({
  token: '<access_token>',
  fingerprint,
  nonce: sdk.createNonce(),
});
```

Example `curl` for authenticated write requests:

```bash
curl -X POST http://localhost:3000/articles \
  -H "Authorization: Bearer <access_token>" \
  -H "X-Fingerprint: <fingerprint>" \
  -H "X-Nonce: <uuid>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Example","content":"Body","published":true}'
```
```json
{
  "errors": [{
    "status": "422",
    "title": "Validation Error",
    "detail": "Email must be a valid email address"
  }],
  "meta": {
    "timestamp": "2024-01-01T00:00:00.000Z",
    "path": "/auth/register"
  }
}
```

## Database Schema

### Users Table
- `id`: String (Primary Key)
- `email`: String (Unique)
- `password`: String (Hashed)
- `firstName`: String
- `lastName`: String
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Articles Table
- `id`: String (Primary Key)
- `title`: String
- `content`: String (Optional)
- `published`: Boolean
- `authorId`: String (Foreign Key to Users)
- `createdAt`: DateTime
- `updatedAt`: DateTime

## Development Scripts

```bash
# Development
npm run start:dev          # Start in development mode with hot reload
npm run start:debug        # Start in debug mode
npm run start              # Start in production mode

# Building
npm run build              # Build the application
npm run build:prod         # Build for production

# Database
npm run prisma:generate    # Generate Prisma client
npm run prisma:migrate     # Run database migrations
npm run prisma:studio      # Open Prisma Studio
npm run prisma:seed        # Seed database with sample data

# Testing
npm run test               # Run unit tests
npm run test:watch         # Run tests in watch mode
npm run test:cov           # Run tests with coverage
npm run test:e2e           # Run e2e tests

# Code Quality
npm run lint               # Run ESLint
npm run format             # Format code with Prettier
```

## Security Considerations

1. **JWT Secret**: Always use a strong, unique JWT secret in production
2. **Password Hashing**: Passwords are automatically hashed using bcrypt
3. **Rate Limiting**: Built-in protection against brute force attacks
4. **Input Validation**: All inputs are validated and sanitized
5. **CORS**: Configure CORS appropriately for your production environment

## Production Deployment

1. **Environment Variables**: Set all required environment variables
2. **Database**: Use a production-grade MySQL instance
3. **HTTPS**: Always use HTTPS in production
4. **Process Manager**: Use PM2 or similar for process management
5. **Monitoring**: Set up logging and monitoring
6. **Backups**: Regular database backups

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the ISC License.

## Support

For questions and support, please open an issue in the repository.
