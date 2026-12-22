# ============================================================================
# Etapa 1: Construcción (NestJS + Prisma Client)
# ============================================================================
FROM node:20-bookworm-slim AS builder

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci
RUN npx prisma generate

COPY tsconfig.json nest-cli.json ./
COPY src ./src/

RUN npm run build

# ============================================================================
# Etapa 2: Ejecución en producción (ligera y lista para operar sin internet)
# ============================================================================
FROM node:20-bookworm-slim AS runner

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NODE_ENV=production
ENV TZ=America/Guayaquil

COPY package*.json ./
COPY prisma ./prisma/

# Instala solo dependencias de producción + CLI de Prisma exacta (para migrate deploy offline)
RUN npm ci --omit=dev \
  && npm install --no-save prisma@5.20.0 \
  && ./node_modules/.bin/prisma generate

COPY --from=builder /app/dist ./dist
COPY docker-entrypoint.sh ./docker-entrypoint.sh

# Normaliza saltos de línea CRLF -> LF (importante cuando se construye desde Windows)
RUN sed -i 's/\r$//' ./docker-entrypoint.sh && chmod +x ./docker-entrypoint.sh

EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=5s --retries=12 --start-period=25s \
  CMD curl -fsS http://127.0.0.1:3000/api/configuracion/parroquia > /dev/null || exit 1

ENTRYPOINT ["./docker-entrypoint.sh"]
