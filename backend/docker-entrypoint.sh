#!/bin/sh
set -e

echo "[Backend] Aplicando migraciones de Prisma..."
./node_modules/.bin/prisma migrate deploy

if [ "${RUN_SEED_ON_START:-true}" = "true" ]; then
  echo "[Backend] Verificando datos iniciales (seed idempotente)..."
  node dist/prisma/seed.js
fi

echo "[Backend] Iniciando servidor NestJS en el puerto ${PORT:-3000}..."
exec node dist/src/main.js
