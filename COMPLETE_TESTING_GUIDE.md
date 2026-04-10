# Complete API Testing Guide

## Overview
This guide covers testing all endpoints of the NestJS JSON:API application using:
1. **cURL commands** (command line)
2. **Postman** (GUI tool)
3. **Swagger UI** (browser-based)

---

## Prerequisites

Ensure the application is running:
```bash
npm run start:dev
```

Verify it's running:
```bash
curl http://localhost:3000/api
```

---

## PART 1: Testing with cURL (Command Line)

### Step 1: Register a New User

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }'
```

**Expected Response:**
```json
{
  "data": {
    "type": "users",
    "id": "cmn...",
    "attributes": {
      "email": "test@example.com",
      "firstName": "Test",
      "lastName": "User"
    }
  }
}
```

---

### Step 2: Login to Get JWT Token

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "type": "users",
      "id": "cmn...",
      "attributes": {
        "email": "test@example.com",
        "firstName": "Test",
        "lastName": "User"
      }
    }
  },
  "links": {
    "self": "http://localhost:3000/auth/login"
  }
}
```

**Save the `access_token` value - you'll need it for all article endpoints!**

---

### Step 3: Get User Profile (Protected Endpoint)

```bash
curl -X GET http://localhost:3000/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Expected Response:**
```json
{
  "data": {
    "type": "users",
    "id": "cmn...",
    "attributes": {
      "email": "test@example.com",
      "firstName": "Test",
      "lastName": "User"
    }
  }
}
```

---

### Step 4: Create an Article (Protected)

```bash
curl -X POST http://localhost:3000/articles \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Article",
    "content": "This is the content of my first article.",
    "published": true
  }'
```

**Expected Response:**
```json
{
  "data": {
    "type": "articles",
    "id": "cmn...",
    "attributes": {
      "title": "My First Article",
      "content": "This is the content of my first article.",
      "published": true,
      "createdAt": "2026-04-09T...",
      "updatedAt": "2026-04-09T..."
    },
    "relationships": {
      "author": {
        "data": {
          "type": "users",
          "id": "cmn..."
        }
      }
    }
  },
  "included": [
    {
      "type": "users",
      "id": "cmn...",
      "attributes": {
        "email": "test@example.com",
        "firstName": "Test",
        "lastName": "User"
      }
    }
  ]
}
```

**Save the article `id` from the response for later steps!**

---

### Step 5: Get All Articles (Protected)

```bash
curl -X GET http://localhost:3000/articles \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**With Pagination:**
```bash
curl -X GET "http://localhost:3000/articles?page[offset]=0&page[limit]=5" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Filter by Published Status:**
```bash
curl -X GET "http://localhost:3000/articles?published=true" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Expected Response:**
```json
{
  "data": [
    {
      "type": "articles",
      "id": "cmn...",
      "attributes": { ... },
      "relationships": { ... }
    }
  ],
  "links": {
    "self": "http://localhost:3000/articles?page[offset]=0&page[limit]=10",
    "first": "http://localhost:3000/articles?page[offset]=0&page[limit]=10",
    "next": "http://localhost:3000/articles?page[offset]=10&page[limit]=10",
    "last": "http://localhost:3000/articles?page[offset=20&page[limit]=10"
  },
  "meta": {
    "total": 25
  }
}
```

---

### Step 6: Get Single Article (Protected)

```bash
curl -X GET http://localhost:3000/articles/ARTICLE_ID_HERE \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

---

### Step 7: Update an Article (Protected)

```bash
curl -X PATCH http://localhost:3000/articles/ARTICLE_ID_HERE \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Article Title",
    "content": "Updated content here"
  }'
```

---

### Step 8: Delete an Article (Protected)

```bash
curl -X DELETE http://localhost:3000/articles/ARTICLE_ID_HERE \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Expected Response:**
```json
{
  "data": null
}
```

---

### Step 9: Test Error Handling

**Invalid Login (Wrong Password):**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "wrongpassword"
  }'
```

**Expected Response:**
```json
{
  "errors": [
    {
      "status": "401",
      "title": "Unauthorized",
      "detail": "Invalid credentials"
    }
  ],
  "meta": { ... }
}
```

**Missing Authorization Header:**
```bash
curl -X GET http://localhost:3000/articles
```

**Expected Response:**
```json
{
  "errors": [
    {
      "status": "401",
      "title": "Unauthorized",
      "detail": "Missing or invalid authorization header"
    }
  ],
  "meta": { ... }
}
```

**Validation Errors (Invalid Email):**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "invalid-email",
    "password": "123",
    "firstName": "",
    "lastName": ""
  }'
```

---

## PART 2: Testing with Postman

### Setup

1. **Download and install Postman**: https://www.postman.com/downloads/

2. **Create a new Collection**: Click "Collections" → "New Collection" → Name it "NestJS JSON:API"

3. **Set up Environment Variables**:
   - Click "Environments" → "Create Environment"
   - Name: "Local Development"
   - Add variables:
     - `baseUrl`: `http://localhost:3000`
     - `token`: (leave empty, we'll set this after login)

### Requests to Create

#### 1. Register User
- **Method**: POST
- **URL**: `{{baseUrl}}/auth/register`
- **Headers**: 
  - `Content-Type`: `application/json`
- **Body** (raw JSON):
```json
{
  "email": "test@example.com",
  "password": "password123",
  "firstName": "Test",
  "lastName": "User"
}
```
- **Tests Tab** (to save user ID):
```javascript
const response = pm.response.json();
pm.environment.set("userId", response.data.id);
```

#### 2. Login
- **Method**: POST
- **URL**: `{{baseUrl}}/auth/login`
- **Headers**: 
  - `Content-Type`: `application/json`
- **Body** (raw JSON):
```json
{
  "email": "test@example.com",
  "password": "password123"
}
```
- **Tests Tab** (to save token):
```javascript
const response = pm.response.json();
pm.environment.set("token", response.data.access_token);
```

#### 3. Get Profile
- **Method**: GET
- **URL**: `{{baseUrl}}/auth/profile`
- **Headers**:
  - `Authorization`: `Bearer {{token}}`

#### 4. Create Article
- **Method**: POST
- **URL**: `{{baseUrl}}/articles`
- **Headers**:
  - `Content-Type`: `application/json`
  - `Authorization`: `Bearer {{token}}`
- **Body** (raw JSON):
```json
{
  "title": "My Postman Article",
  "content": "Created via Postman",
  "published": true
}
```
- **Tests Tab**:
```javascript
const response = pm.response.json();
pm.environment.set("articleId", response.data.id);
```

#### 5. Get All Articles
- **Method**: GET
- **URL**: `{{baseUrl}}/articles`
- **Headers**:
  - `Authorization`: `Bearer {{token}}`

#### 6. Get Single Article
- **Method**: GET
- **URL**: `{{baseUrl}}/articles/{{articleId}}`
- **Headers**:
  - `Authorization`: `Bearer {{token}}`

#### 7. Update Article
- **Method**: PATCH
- **URL**: `{{baseUrl}}/articles/{{articleId}}`
- **Headers**:
  - `Content-Type`: `application/json`
  - `Authorization`: `Bearer {{token}}`
- **Body** (raw JSON):
```json
{
  "title": "Updated via Postman"
}
```

#### 8. Delete Article
- **Method**: DELETE
- **URL**: `{{baseUrl}}/articles/{{articleId}}`
- **Headers**:
  - `Authorization`: `Bearer {{token}}`

### Running the Collection

1. Run requests in order: Register → Login → (others)
2. The token will be automatically saved after login
3. All subsequent requests will use the saved token

---

## PART 3: Testing with Swagger UI

### Access Swagger

Open your browser and go to:
```
http://localhost:3000/api
```

### Testing Steps

#### 1. Register a User

1. Find **Auth** section → Click **POST /auth/register**
2. Click **"Try it out"** button
3. In the Request Body, enter:
```json
{
  "email": "swagger@test.com",
  "password": "password123",
  "firstName": "Swagger",
  "lastName": "User"
}
```
4. Click **Execute**
5. Save the returned user ID

#### 2. Login

1. Click **POST /auth/login**
2. Click **"Try it out"**
3. Enter request body:
```json
{
  "email": "swagger@test.com",
  "password": "password123"
}
```
4. Click **Execute**
5. **Copy the `access_token` value** (without quotes)

#### 3. Authorize for Protected Endpoints

1. Click the **"Authorize"** button at the top of the page (green button with lock icon)
2. In the value field, enter: `Bearer YOUR_COPIED_TOKEN`
3. Click **Authorize**
4. Click **Close**

#### 4. Create Article

1. Find **Articles** section → Click **POST /articles**
2. Click **"Try it out"**
3. Enter request body:
```json
{
  "title": "Swagger Article",
  "content": "Created using Swagger UI",
  "published": true
}
```
4. Click **Execute**
5. Save the returned article ID

#### 5. Get All Articles

1. Click **GET /articles**
2. Click **"Try it out"**
3. Add query parameters (optional):
   - `page[offset]`: 0
   - `page[limit]`: 5
   - `published`: true
4. Click **Execute**

#### 6. Get Single Article

1. Click **GET /articles/{id}**
2. Click **"Try it out"**
3. Enter the article ID in the `id` field
4. Click **Execute**

#### 7. Update Article

1. Click **PATCH /articles/{id}**
2. Click **"Try it out"**
3. Enter article ID
4. Enter request body:
```json
{
  "title": "Updated via Swagger"
}
```
5. Click **Execute**

#### 8. Delete Article

1. Click **DELETE /articles/{id}**
2. Click **"Try it out"**
3. Enter article ID
4. Click **Execute**

---

## Quick Reference: All Endpoints

| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/auth/register` | POST | No | Register new user |
| `/auth/login` | POST | No | Login and get JWT |
| `/auth/profile` | GET | Yes | Get current user |
| `/articles` | POST | Yes | Create article |
| `/articles` | GET | Yes | List all articles |
| `/articles/{id}` | GET | Yes | Get single article |
| `/articles/{id}` | PATCH | Yes | Update article |
| `/articles/{id}` | DELETE | Yes | Delete article |

---

## Troubleshooting

### Issue: "Cannot GET /"
- The root endpoint is not defined. Use `/api` for Swagger or the specific endpoints above.

### Issue: "401 Unauthorized"
- JWT token is missing or expired
- Ensure you're including `Authorization: Bearer TOKEN` header
- Re-login to get a fresh token

### Issue: "404 Not Found"
- Check the URL path is correct
- Verify the resource ID exists

### Issue: "400 Validation Error"
- Check your request body format
- Ensure all required fields are provided
- Verify data types (email must be valid email format)

### Issue: "500 Internal Server Error"
- Check server logs for details
- Verify database connection
- Ensure Prisma migrations have been run: `npx prisma migrate dev`

---

## Seed Database with Sample Data

To quickly populate the database with test data:

```bash
npm run prisma:seed
```

This creates:
- User: john.doe@example.com / password123
- 3 sample articles

Then you can immediately test login with these credentials.

---

## Summary

You now have three ways to test the API:
1. **cURL** - Quick command-line testing
2. **Postman** - Professional API testing with collections
3. **Swagger UI** - Interactive browser-based testing

All endpoints are documented and ready to use!
