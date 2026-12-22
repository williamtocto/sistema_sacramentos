# Guía de Despliegue Full Docker y Arranque Automático en Windows

**Sistema Automatizado de los Sacramentos — Parroquia San Pedro de Sayausí**

Esta guía explica cómo instalar el sistema una sola vez y dejarlo configurado para que **cada vez que se apague y vuelva a encender la computadora Windows, el sistema se levante y se abra automáticamente** sin que el usuario tenga que ejecutar comandos.

---

## Arquitectura desplegada en Docker

El archivo `docker-compose.yml` levanta y mantiene automáticamente 3 servicios integrados con `restart: unless-stopped`:

| Contenedor | Servicio | Puerto | Función |
| :--- | :--- | :--- | :--- |
| `sacramentos_db` | PostgreSQL 16 | `5432` | Base de datos persistente (volumen `pgdata`, zona horaria `America/Guayaquil`). |
| `sacramentos_backend` | NestJS + Prisma | `3000` | Al arrancar aplica automáticamente `prisma migrate deploy`, ejecuta `seed` idempotente y expone `/api`. |
| `sacramentos_frontend` | React + Nginx | **`8080`** | Sirve la aplicación web y hace proxy inverso `/api` → `backend:3000`. |

- **Dirección local del sistema:** http://localhost:8080
- **Desde otra PC en la misma red Wi-Fi / LAN:** `http://<IP_DE_ESTA_PC>:8080` (requiere permitir el puerto `8080` en el Firewall de Windows si se accede desde otra máquina).

---

## Paso 1: Preparación (solo una vez)

1. **Ubicación recomendada:** En la computadora definitiva de la parroquia, copia la carpeta del proyecto a una ruta local fuera de OneDrive, por ejemplo:
   ```text
   C:\sistema_sacramentos
   ```
   *(Esto evita que la sincronización de OneDrive bloquee archivos. OneDrive puede usarse luego únicamente para guardar los respaldos `.sql`).*
2. **Instalar Docker Desktop para Windows:**
   - Si todavía no está instalado, descárgalo desde https://www.docker.com/products/docker-desktop/ (o deja que el instalador `1_INSTALAR_Y_DESPLEGAR.bat` lo instale con `winget`).
   - Abre **Docker Desktop → Settings → General** y verifica que esté marcada la casilla:
     - **`Start Docker Desktop when you sign in to your computer`**

---

## Paso 2: Instalación y Despliegue en 1 Clic (solo una vez)

Haz doble clic en:

```text
scripts\1_INSTALAR_Y_DESPLEGAR.bat
```

Este asistente hace todo automáticamente:
1. Verifica que Docker Desktop esté instalado y activo (si está cerrado, lo abre y espera).
2. Compila y levanta los 3 contenedores (`docker compose up -d --build`).
3. Espera a que PostgreSQL esté listo, se apliquen migraciones Prisma, corra el `seed` inicial y responda el sistema.
4. Si existe `Sacramentos_Exportacion.xlsx` en la raíz, te pregunta (`S/N`) si deseas importar los registros históricos de Visual FoxPro (es seguro volver a correrlo, no duplica datos).
5. Configura el **arranque automático de Windows** y crea el icono **"Sistema de Sacramentos"** en el Escritorio.
6. Abre automáticamente http://localhost:8080 en el navegador.

---

## Paso 3: Cómo funciona en el día a día (usuario no técnico)

Una vez instalado, cuando apaguen la computadora y la vuelvan a prender al día siguiente:

1. El usuario enciende la PC e inicia sesión en Windows.
2. Windows ejecuta automáticamente el lanzador silencioso (`scripts\ABRIR_SISTEMA.vbs`) registrado en la carpeta **Inicio** (`shell:startup`).
3. No se abre ninguna ventana negra de consola. Si Docker aún está arrancando, aparece un pequeño cuadro amigable: *"Parroquia San Pedro de Sayausí — Iniciando Sistema de Sacramentos, por favor espere..."*.
4. El lanzador se asegura de que **Docker Desktop** esté iniciado, levanta los contenedores (`docker compose up -d`), espera a que el servidor responda y **abre automáticamente el navegador** en el Sistema de Sacramentos.
5. Si el usuario cierra el navegador durante el día, basta con hacer doble clic en el icono **"Sistema de Sacramentos"** del Escritorio para volver a abrirlo al instante.

---

## Scripts de mantenimiento incluidos (`scripts/`)

| Archivo | Para qué sirve |
| :--- | :--- |
| `scripts\1_INSTALAR_Y_DESPLEGAR.bat` | Instalación inicial, compilación de imágenes Docker, migraciones, importación opcional de Excel y configuración de auto-arranque. |
| `scripts\ABRIR_SISTEMA.vbs` | Lanzador silencioso (usado por el Escritorio y por el Inicio de Windows). |
| `scripts\RESPALDAR_BD.bat` | Crea un respaldo completo de la base de datos en `backups\sacramentos_FECHA_HORA.sql`. |
| `scripts\DETENER_SISTEMA.bat` | Detiene los contenedores de forma segura si necesitas hacer mantenimiento. |
| `scripts\DESINSTALAR_AUTOARRANQUE.bat` | Quita el acceso directo de Inicio de Windows (y opcionalmente el del Escritorio). |
| `scripts\inicio.log` | Registro de eventos del arranque automático (útil para soporte técnico). |

---

## Restaurar un respaldo de base de datos (emergencia)

Si alguna vez necesitas restaurar un archivo `.sql` generado por `RESPALDAR_BD.bat`:

```powershell
Get-Content .\backups\sacramentos_20261205_090000.sql -Raw | docker exec -i sacramentos_db psql -U postgres -d sacramentos_db
```

## Actualizar el sistema tras cambios de código

Si en el futuro haces mejoras en `backend/` o `frontend/`, simplemente ejecuta de nuevo:

```powershell
docker compose up -d --build
```
*(Tus datos de PostgreSQL no se borran porque residen en el volumen persistente `pgdata`.)*
