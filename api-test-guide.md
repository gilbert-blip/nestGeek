# API Testing Guide

## Setup Instructions

### 1. Install MySQL 8
```bash
# Install MySQL using Homebrew
brew install mysql
brew services start mysql

# Or download from: https://dev.mysql.com/downloads/mysql/
```

### 2. Create Database
```bash
mysql -u root -p
CREATE DATABASE IF NOT EXISTS nestgeek;
EXIT;
```

### 3. Create .env File
Create `.env` file in project root:
```env
DATABASE_URL="mysql://root:password@localhost:3306/nestgeek?schema=public"
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production-nestgeek-2024"
JWT_EXPIRES_IN="7d"
PORT=3000
NODE_ENV=development
THROTTLE_TTL=60
THROTTLE_LIMIT=10
```

### 4. Run Setup Script
```bash
./test-setup.sh
```

Or manually:
```bash
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run start:dev
```

## API Testing Steps

### 1. Start the Application
- Open terminal: `npm run start:dev`
- Application runs at: `http://localhost:3000`
- Swagger docs at: `http://localhost:3000/api`

### 2. Test Authentication Endpoints

#### Register a New User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "users",
      "attributes": {
        "email": "test@example.com",
        "password": "password123",
        "firstName": "Test",
        "lastName": "User"
      }
    }
  }'
```

**Expected Response:**
```json
{
  "data": {
    "type": "users",
    "id": "user_id",
    "attributes": {
      "email": "test@example.com",
      "firstName": "Test",
      "lastName": "User"
    }
  }
}
```

#### Login (Get JWT Token)
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "users",
      "attributes": {
        "email": "test@example.com",
        "password": "password123"
      }
    }
  }'
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "type": "users",
    "id": "user_id",
    "attributes": {
      "email": "test@example.com",
      "firstName": "Test",
      "lastName": "User"
    }
  }
}
```

#### Test Protected Endpoint
```bash
# Replace YOUR_JWT_TOKEN with the token from login response
curl -X GET http://localhost:3000/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 3. Test Article CRUD Operations

#### Create Article
```bash
curl -X POST http://localhost:3000/articles \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "articles",
      "attributes": {
        "title": "My Test Article",
        "content": "This is a test article content.",
        "published": true
      }
    }
  }'
```

#### Get All Articles (with pagination)
```bash
curl -X GET "http://localhost:3000/articles?page[offset]=0&page[limit]=5&published=true" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Get Single Article
```bash
curl -X GET http://localhost:3000/articles/ARTICLE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Update Article
```bash
curl -X PATCH http://localhost:3000/articles/ARTICLE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "articles",
      "id": "ARTICLE_ID",
      "attributes": {
        "title": "Updated Article Title"
      }
    }
  }'
```

#### Delete Article
```bash
curl -X DELETE http://localhost:3000/articles/ARTICLE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 4. Test JSON:API Compliance

Verify responses include:
- `data` section with `type`, `id`, `attributes`
- `links` section with pagination links
- `included` section for related resources
- Proper error format for failed requests

### 5. Test Error Handling

#### Test Invalid Credentials
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "users",
      "attributes": {
        "email": "wrong@example.com",
        "password": "wrongpassword"
      }
    }
  }'
```

#### Test Unauthorized Access
```bash
curl -X GET http://localhost:3000/articles
# Should return 401 Unauthorized
```

#### Test Validation Errors
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "users",
      "attributes": {
        "email": "invalid-email",
        "password": "123"
      }
    }
  }'
```

### 6. Test Swagger Documentation

Visit `http://localhost:3000/api` in your browser:
- Verify all endpoints are documented
- Test endpoints directly from Swagger UI
- Check request/response schemas

## Quick Test Commands

Copy these commands after starting the server:

```bash
# 1. Register user
REGISTER_RESPONSE=$(curl -s -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "users",
      "attributes": {
        "email": "test@example.com",
        "password": "password123",
        "firstName": "Test",
        "lastName": "User"
      }
    }
  }')

echo "Register Response:"
echo $REGISTER_RESPONSE | jq .

# 2. Login and get token
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "users",
      "attributes": {
        "email": "test@example.com",
        "password": "password123"
      }
    }
  }' | jq -r '.access_token')

echo "Token: $TOKEN"

# 3. Create article
ARTICLE_RESPONSE=$(curl -s -X POST http://localhost:3000/articles \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "articles",
      "attributes": {
        "title": "Test Article",
        "content": "Test content",
        "published": true
      }
    }
  }')

echo "Create Article Response:"
echo $ARTICLE_RESPONSE | jq .

# 4. Get articles
curl -s -X GET "http://localhost:3000/articles?page[offset]=0&page[limit]=5" \
  -H "Authorization: Bearer $TOKEN" | jq .
```

## Troubleshooting

### Common Issues

1. **MySQL Connection Error**
   - Ensure MySQL is running: `brew services list | grep mysql`
   - Check MySQL credentials in .env file
   - Verify database exists: `mysql -u root -e "SHOW DATABASES;"`

2. **Prisma Migration Error**
   - Delete and recreate database: `mysql -u root -e "DROP DATABASE IF EXISTS nestgeek; CREATE DATABASE nestgeek;"`
   - Run `npx prisma db push` again

3. **JWT Token Issues**
   - Check JWT_SECRET in .env file
   - Ensure token is properly formatted in Authorization header

4. **Port Already in Use**
   - Kill process on port 3000: `lsof -ti:3000 | xargs kill`
   - Or change PORT in .env file

### Health Check

After starting the server, run this quick health check:

```bash
# Check server is running
curl http://localhost:3000

# Check Swagger docs
curl http://localhost:3000/api

# Check database connection (should return user data if seeded)
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "type": "users",
      "attributes": {
        "email": "john.doe@example.com",
        "password": "password123"
      }
    }
  }'
```

## Success Indicators

Your setup is successful when:
1. Server starts without errors
2. Swagger UI loads at `http://localhost:3000/api`
3. User registration returns proper JSON:API format
4. Login returns JWT token
5. Article CRUD operations work with authentication
6. All responses follow JSON:API specification
7. Error responses are properly formatted
