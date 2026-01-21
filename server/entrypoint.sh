#!/bin/sh
set -e

echo "Running Prisma migrations..."
npx prisma migrate deploy --schema /app/prisma/schema.prisma

echo "Starting API..."
exec node dist/index.js
