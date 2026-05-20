#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Starting Postgres + Redis"
docker compose up -d postgres redis

echo "==> Waiting for Postgres"
until docker compose exec -T postgres pg_isready -U hotelier -d hotelier_content >/dev/null 2>&1; do
  sleep 1
done

echo "==> Installing dependencies"
npm install --ignore-scripts

echo "==> Prisma generate + migrate + seed"
npx prisma generate
npx prisma migrate deploy
npx prisma db seed

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

echo ""
echo "Bootstrap complete. Next steps:"
echo "  npm run start:api:dev"
echo "  curl -X POST http://localhost:3000/api/v1/pipeline/run -H 'Content-Type: application/json' -d '{\"countryCodes\":[\"TR\",\"AE\"]}'"
echo ""
echo "Or CLI pipeline (no API):"
echo "  npm run pipeline:run -- TR AE"
