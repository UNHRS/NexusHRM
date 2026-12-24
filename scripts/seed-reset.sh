#!/usr/bin/env bash
set -euo pipefail

echo "Resetting and reseeding the database..."
cd server
npx prisma migrate reset --force
echo "Database reset complete."
