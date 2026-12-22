# Sistema Automatizado de los Sacramentos
**Arquidiócesis de Cuenca — Parroquia Eclesiástica San Pedro de Sayausí**

Sistema Full-Stack modernizado con **PostgreSQL 16 + NestJS + Prisma ORM + React (Vite + TypeScript) + Ant Design v5**.

## Módulos Implementados (Fase 1)
- **Base de datos normalizada (3NF):** Entidad central `Persona` con validación estricta de cédula ecuatoriana (Módulo 10 + restricción `@unique`, permitiendo opcionalidad solo en registros históricos).
- **Bautizos:** Libro, folio, acta, Registro Civil, filiación (padres), 1 a 4 padrinos/madrinas, celebrante, párroco, nota marginal y arancel/pago.
- **Primera Comunión:** Reutilización automática de personas ya bautizadas, catequesis, padrinos, observaciones y arancel/pago.
- **Confirmación:** Vínculo automático a los datos de Bautizo previo si existe en BD, obispo/ministro delegado, padrinos y arancel/pago.
- **Utilitarios / Configuración:** Gestión de Párrocos/Sacerdotes, catálogo de Aranceles/Costos (pagado/exonerado/pendiente) y parámetros institucionales de la Parroquia.
- **Escalabilidad Fase 2:** Modelos `Matrimonio`, `NotificacionMatrimonio`, `AvisoMatrimonio`, `Defuncion` y `EntregaPartida` listos en `backend/prisma/schema.prisma`.

## Requisitos Previos
- [Node.js](https://nodejs.org/) v20 o superior
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

## Despliegue Automático (Full Docker + Auto-arranque en Windows) — Recomendado

Para instalar el sistema completo (PostgreSQL + Backend + Frontend Nginx) y dejarlo configurado para que **se levante y abra automáticamente al encender Windows**, ejecuta con doble clic:

```text
scripts\1_INSTALAR_Y_DESPLEGAR.bat
```

La aplicación quedará disponible en `http://localhost:8080`. Consulta todos los detalles (auto-arranque, respaldos y red local) en [`DESPLIEGUE_DOCKER_WINDOWS.md`](./DESPLIEGUE_DOCKER_WINDOWS.md).

## Inicio Rápido en Modo Desarrollo

### 1. Levantar solo PostgreSQL con Docker Compose
```powershell
docker compose up -d postgres
```

### 2. Backend (NestJS + Prisma + Seed inicial)
```powershell
cd backend
npm install
npx prisma migrate dev --name init_normalizado
npx prisma generate
npx prisma db seed
npm run start:dev
```
API disponible en `http://localhost:3000/api`.

### 3. Frontend (React + Vite + Ant Design)
En otra terminal:
```powershell
cd frontend
npm install
npm run dev
```
Aplicación disponible en `http://localhost:5173`.
