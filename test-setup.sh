#!/bin/bash

echo "=== NestJS JSON:API API Setup and Test Script ==="
echo ""

# Step 1: Check if MySQL is running
echo "Step 1: Checking MySQL installation..."
if command -v mysql &> /dev/null; then
    echo "MySQL is installed"
    mysql --version
else
    echo "MySQL is NOT installed. Please install MySQL 8 first:"
    echo "brew install mysql"
    echo "brew services start mysql"
    exit 1
fi

echo ""
echo "Step 2: Testing MySQL connection..."
if mysql -u root -e "SELECT 1;" &> /dev/null; then
    echo "MySQL connection successful"
else
    echo "Cannot connect to MySQL. Please ensure MySQL is running:"
    echo "brew services start mysql"
    echo "Or start MySQL from System Preferences"
    exit 1
fi

echo ""
echo "Step 3: Creating database..."
mysql -u root -e "CREATE DATABASE IF NOT EXISTS nestgeek;" 2>/dev/null
echo "Database 'nestgeek' created or already exists"

echo ""
echo "Step 4: Checking .env file..."
if [ -f ".env" ]; then
    echo ".env file exists"
    echo "Please ensure it contains:"
    echo 'DATABASE_URL="mysql://root:password@localhost:3306/nestgeek?schema=public"'
    echo 'JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"'
    echo "PORT=3000"
    echo "NODE_ENV=development"
else
    echo ".env file does not exist. Please create it with the content above."
    exit 1
fi

echo ""
echo "Step 5: Generating Prisma client..."
npx prisma generate

echo ""
echo "Step 6: Running database migrations..."
npx prisma db push

echo ""
echo "Step 7: Seeding database..."
npm run prisma:seed

echo ""
echo "Step 8: Starting development server..."
echo "Server will start at http://localhost:3000"
echo "Swagger docs at http://localhost:3000/api"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

npm run start:dev
