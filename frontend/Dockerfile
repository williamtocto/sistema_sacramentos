# ============================================================================
# Etapa 1: Compilación de React + Vite
# ============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Usa /api relativo para pasar por el proxy inverso de Nginx (funciona local y en red LAN)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# ============================================================================
# Etapa 2: Servidor web Nginx (ligero y estable)
# ============================================================================
FROM nginx:1.27-alpine AS runner

ENV TZ=America/Guayaquil

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=5s --retries=10 --start-period=10s \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
