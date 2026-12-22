# Resumen General del Proyecto: Sistema Automatizado de los Sacramentos

**Institución beneficiaria:** Arquidiócesis de Cuenca — Parroquia Eclesiástica San Pedro de Sayausí (Cuenca, Azuay, Ecuador)  
**Propósito de este documento:** Servir como documento fuente integral (funcional, técnico y estructural) para la elaboración de fases, entregables, estimación de esfuerzo y cronograma retrospectivo o de referencia del proyecto.

---

## 1. Visión General y Contexto del Proyecto

El **Sistema Automatizado de los Sacramentos** es una aplicación web **Full-Stack** diseñada para modernizar y reemplazar un sistema heredado de escritorio construido originalmente en **Visual FoxPro** (carpeta `Sacramen/`).

El objetivo central del proyecto fue migrar el archivo histórico parroquial (más de 3,000 actas sacramentales distribuidas en archivos `.DBF`) hacia una **base de datos relacional normalizada en Tercera Forma Normal (3FN)**, evitando la duplicación de personas entre sacramentos, incorporando validaciones de identidad ecuatoriana, control financiero de aranceles/exoneraciones, búsquedas instantáneas y generación fiel de certificados oficiales listos para imprimir o guardar en PDF.

### Arquitectura de Alto Nivel

```mermaid
flowchart LR
    Legacy["Sistema Legado Visual FoxPro (.DBF / .FRX)"] --> Excel["Exportación Intermedia (Sacramentos_Exportacion.xlsx)"]
    Excel --> ETL["Script ETL Idempotente (import-excel.ts)"]
    ETL --> DB[("PostgreSQL 16 en Docker")]
    FE["Frontend SPA (React 18 + TypeScript + Ant Design 5)"] <-->|"REST API JSON (/api)"| BE["Backend API (NestJS 10 + Prisma ORM 5)"]
    BE <--> DB
    FE --> PDF["Vista Previa y Generación PDF/Impresión A4 (iframe + @page CSS)"]
```

---

## 2. Stack Tecnológico y Decisiones Técnicas

| Capa | Tecnología / Herramienta | Detalle Técnico Clave |
| :--- | :--- | :--- |
| **Base de Datos** | PostgreSQL 16 (`postgres:16-alpine`) | Desplegada mediante `docker-compose.yml` con volumen persistente (`pgdata`), healthcheck `pg_isready` y zona horaria `America/Guayaquil`. |
| **ORM y Migraciones** | Prisma ORM 5.20 | Esquema declarativo en `backend/prisma/schema.prisma` con **14 modelos**, **5 enums**, índices compuestos por libro/folio/acta y fechas, más historial de migraciones SQL y script de datos iniciales (`backend/prisma/seed.ts`). |
| **Backend (API)** | NestJS 10.4 + TypeScript 5.5 + Express | Arquitectura modular REST con prefijo global `/api`, CORS habilitado, `ValidationPipe` global (`transform: true`, `whitelist: true`), DTOs con `class-validator` y filtro global de excepciones Prisma (`backend/src/common/filters/prisma-exception.filter.ts`). |
| **Frontend (UI)** | React 18.3 + TypeScript 5.5 + Vite 5.4 | Interfaz empresarial con **Ant Design v5** (`antd` 5.21 + `@ant-design/icons`) localizada en español (`es_ES`), cliente HTTP centralizado con **Axios** (`frontend/src/api/client.ts`) y manejo de fechas con **Day.js** (`es`). |
| **Migración ETL** | Node.js (`ts-node`) + SheetJS (`xlsx` 0.18.5) | Script `backend/prisma/import-excel.ts` que limpia, normaliza, deduplica y carga el archivo `Sacramentos_Exportacion.xlsx` hacia PostgreSQL. |
| **Certificados / PDF** | HTML5 + CSS `@page` A4 + `iframe` de impresión | Implementado en el cliente (`frontend/src/components/CertificadoPreviewModal.tsx`) replicando con fidelidad los reportes `.FRX` históricos y el escudo `frontend/public/sanpedro.bmp`, con soporte para impresión física o guardado directo como PDF. |

---

## 3. Arquitectura de Base de Datos (Modelo Relacional 3FN)

El diseño de base de datos en `backend/prisma/schema.prisma` rompe con las tablas planas y repetitivas de FoxPro mediante un modelo normalizado centrado en la entidad **`Persona`**:

- **Entidad central `Persona` (`personas`):**
  - Almacena una sola vez los datos civiles y demográficos (cédula, apellidos, nombres, fecha y lugar de nacimiento, sexo, teléfono, dirección).
  - **Auto-relación de filiación:** `padreId` y `madreId` apuntan a la misma tabla `Persona`, evitando texto repetido.
  - **Integridad de sacramentos irrepetibles:** Relación `1:1` (`personaId @unique`) con `Bautizo`, `Comunion`, `Confirmacion` y `Defuncion` para impedir registros duplicados de un mismo sacramento en la misma persona.
  - **Soporte a segundas nupcias:** Relación `1:N` con `Matrimonio` (`matrimoniosComoEsposo`, `matrimoniosComoEsposa`) para permitir matrimonios posteriores (por ejemplo, en casos de viudez).
- **Tabla polimórfica `ParticipanteSacramento` (`participantes_sacramento`):**
  - Unifica a padrinos, madrinas y testigos (`RolParticipante`: `PADRINO`, `MADRINA`, `TESTIGO`) vinculados por `personaId` y ordenados (`orden`) hacia `Bautizo`, `Comunion`, `Confirmacion` o `Matrimonio`.
- **Catálogo de Ministros (`Parroco` / `parrocos`):**
  - Registra sacerdotes, obispos y diáconos con título, comunidad/congregación, teléfono, estado `activo` y bandera única `esParrocoActual` (para firma por defecto en certificados).
  - Los sacramentos admiten tanto `ministroId` (sacerdote normalizado del catálogo) como `ministroExterno` / `obispoMinistro` (texto libre para celebrantes externos o registros históricos).
- **Módulo Económico y Configuración (`ConfiguracionParroquia`, `TipoArancel`, `RegistroPago`):**
  - `ConfiguracionParroquia`: registro único (`id = 1`) con nombre, arquidiócesis, iglesia por defecto, parroquia civil, ciudad, país, dirección, teléfono fijo, móvil, correo, RUC y pie de certificado.
  - `TipoArancel`: catálogo de tarifas por `TipoTramite` (`BAUTIZO`, `COMUNION`, `CONFIRMACION`, `MATRIMONIO`, `DEFUNCION`, `CERTIFICADO`, `OTRO`).
  - `RegistroPago`: vinculado `1:1` a cada sacramento o entrega de partida; controla `EstadoPago` (`PAGADO`, `EXONERADO`, `PENDIENTE`), monto, `MetodoPago` (`EFECTIVO`, `TRANSFERENCIA`, `TARJETA`, `OTRO`), número de recibo, fecha de pago y motivo de exoneración.
- **Tablas Sacramentales y Complementarias:**
  - `Bautizo`, `Comunion`, `Confirmacion`, `Matrimonio`, `NotificacionMatrimonio`, `AvisoMatrimonio`, `Defuncion`.
  - `EntregaPartida` (`entregas_partidas`): modelo preparado en el esquema para la trazabilidad y facturación de emisión de certificados/partidas (con soporte para expansión futura).

---

## 4. Módulos Funcionales Implementados

El sistema cuenta con **9 módulos en el backend** (`backend/src/app.module.ts`) y **9 secciones en la interfaz web** (`frontend/src/App.tsx`):

### 4.1 Panel Principal (Dashboard)
- **Archivos:** `frontend/src/pages/DashboardPage.tsx`, `backend/src/configuracion/configuracion.service.ts` (`GET /api/configuracion/resumen`).
- **Funcionalidad:** Encabezado institucional dinámico, tarjetas KPI clickeables con contadores en tiempo real (Bautizos, Comuniones, Confirmaciones, Matrimonios, Defunciones, Personas registradas, Párrocos activos, recaudación total en USD y relación de trámites pagados vs. exonerados) y botones de acceso rápido a cada libro sacramental.

### 4.2 Módulo de Bautizos
- **Archivos:** `backend/src/bautizos/bautizos.service.ts`, `frontend/src/pages/BautizosPage.tsx`.
- **Qué gestiona:**
  - Datos de la persona bautizada (reutilizable o nueva) y filiación normalizada (padre y madre).
  - Ubicación en archivo parroquial: **Libro, Folio y Número de Acta**.
  - Datos del **Registro Civil ecuatoriano**: Año, Tomo, Folio, Acta y Parroquia civil.
  - Datos de celebración: Iglesia, lugar y fecha de bautizo.
  - Sacerdote celebrante (de catálogo o externo) y Párroco certificador.
  - **1 a 4 padrinos/madrinas** vinculados a la tabla `Persona`.
  - Nota marginal/observaciones y registro de arancel/pago.
  - Vista de ficha de detalle y emisión de **Fe de Bautismo** en formato oficial A4/PDF.

### 4.3 Módulo de Primera Comunión
- **Archivos:** `backend/src/comuniones/comuniones.service.ts`, `frontend/src/pages/ComunionesPage.tsx`.
- **Qué gestiona:**
  - Reutilización automática de personas ya bautizadas: al seleccionar una persona existente con bautizo en BD, **autocompleta la nota marginal** con la fecha, iglesia, libro, folio y acta de su bautismo.
  - Ubicación en libro parroquial: **Libro, Página y Número de Acta**.
  - Datos de celebración: Iglesia, lugar, fecha de comunión y **centro de catequesis / catequista**.
  - Celebrante, párroco, padrino/madrina, nota marginal y arancel/pago.
  - Vista de ficha y emisión de **Certificado de Primera Comunión** en A4/PDF.

### 4.4 Módulo de Confirmación
- **Archivos:** `backend/src/confirmaciones/confirmaciones.service.ts`, `frontend/src/pages/ConfirmacionesPage.tsx`.
- **Qué gestiona:**
  - **Vínculo automático al Bautizo previo:** tanto en frontend como en backend, si la persona ya tiene bautizo registrado en la base de datos, se prellenan automáticamente la iglesia, lugar y fecha de bautizo; si fue bautizada en otra parroquia, permite ingreso manual.
  - Ubicación: **Libro, Página y Número de Acta**.
  - Celebración: Iglesia, lugar, fecha y **Obispo o Ministro Delegado** (desde catálogo o campo libre).
  - Padrinos/madrinas, nota marginal y arancel/pago.
  - Vista de ficha y emisión de **Certificado de Confirmación** en A4/PDF.

### 4.5 Módulo de Matrimonio (3 Submódulos en Pestañas)
- **Archivos:** `backend/src/matrimonios/matrimonios.controller.ts`, `backend/src/matrimonios/matrimonios.service.ts`, `frontend/src/pages/MatrimoniosPage.tsx`.
- **Submódulo 1 — Actas de Matrimonio (`ACTMAT`):**
  - Selección o creación inline de **Esposo** y **Esposa** (con validación de que no sean la misma persona y consulta automática de sus padres y bautizos).
  - Libro, Folio, Acta + datos del **Registro Civil** (Año, Tomo, Folio, Acta, Parroquia).
  - Fecha de matrimonio, sacerdote celebrante, párroco, lista dinámica de **Testigos y Padrinos**, nota marginal y pago.
  - Vista de ficha y emisión de **Acta de Matrimonio Eclesiástico** en A4/PDF.
- **Submódulo 2 — Notificaciones de Matrimonio (`NOTMAT`):**
  - CRUD completo y buscador de notificaciones interparroquiales de matrimonio (contrayente, cónyuge, padres, datos del bautizo —iglesia, lugar, fecha, tomo, página, acta—, fecha de matrimonio y observaciones).
- **Submódulo 3 — Avisos de Matrimonio (`AVIMAT`):**
  - CRUD completo y buscador de avisos matrimoniales (contrayente, cónyuge, padres, referencia de bautizo, tomo/folio/número, lugar y fecha de matrimonio, observaciones).

### 4.6 Módulo de Defunciones / Exequias
- **Archivos:** `backend/src/defunciones/defunciones.service.ts`, `frontend/src/pages/DefuncionesPage.tsx`.
- **Qué gestiona:**
  - Persona fallecida (vinculada a su ficha única e historial sacramental), filiación (padres) y restricción `1:1` para evitar actas duplicadas.
  - Libro, Folio, Acta + datos del **Registro Civil**.
  - Datos de exequias/celebración (iglesia, lugar, fecha) y de defunción (**lugar y fecha de fallecimiento, edad, causa de muerte y cementerio**).
  - Celebrante, párroco, nota marginal y arancel/pago.
  - Vista de ficha y emisión de **Acta de Defunción** en A4/PDF.

### 4.7 Directorio Central de Personas
- **Archivos:** `backend/src/personas/personas.service.ts`, `frontend/src/pages/PersonasPage.tsx`.
- **Qué gestiona:**
  - Padrón único de fieles, padres, padrinos y testigos con búsqueda instantánea por cédula, apellidos o nombres.
  - Muestra etiquetas visuales con todos los sacramentos vinculados a cada persona (Bautizo, Comunión, Confirmación, Matrimonio, Defunción) y sus libros/actas.
  - Permite editar datos faltantes (por ejemplo, agregar la cédula a registros históricos antiguos) y evita eliminar personas vinculadas a sacramentos (`onDelete: Restrict`).

### 4.8 Gestión de Párrocos y Sacerdotes
- **Archivos:** `backend/src/parrocos/parrocos.service.ts`, `frontend/src/pages/ParrocosPage.tsx`.
- **Qué gestiona:**
  - CRUD completo de ministros (título, apellidos, nombres, cédula opcional, comunidad/congregación, teléfono, observaciones).
  - Switch rápido de activación/desactivación (`PATCH /api/parrocos/:id/estado`).
  - Control transaccional de **Párroco Actual** (`esParrocoActual`): al marcar uno nuevo, desmarca automáticamente al anterior para mantener un único firmante por defecto.

### 4.9 Utilitarios: Aranceles y Configuración Parroquial
- **Archivos:** `backend/src/configuracion/configuracion.controller.ts`, `frontend/src/pages/ConfiguracionPage.tsx`.
- **Qué gestiona:**
  - **Pestaña Aranceles y Costos:** CRUD de tarifas por tipo de trámite (Bautizo $15, Comunión $10, Confirmación $15, Certificado $3, Matrimonio $50, Defunción $10 en el seed inicial) que precargan automáticamente los montos en los formularios.
  - **Pestaña Datos de la Parroquia:** edición de nombre, arquidiócesis, iglesia por defecto, parroquia civil, ciudad, país, dirección, teléfono fijo, móvil, correo, RUC y pie de certificado (datos consumidos dinámicamente por el Dashboard y los certificados PDF).

---

## 5. Detalles Técnicos Clave y Características Transversales

Estos son los mecanismos de ingeniería más relevantes que explican *cómo* está construido el sistema:

1. **Validación Estricta de Cédula Ecuatoriana (Doble Capa):**
   - Implementada tanto en backend (`backend/src/common/validators/cedula-ecuador.validator.ts`) mediante el decorador `@IsEcuadorianCedula()` como en frontend (`frontend/src/utils/cedula.ts`).
   - Valida longitud exacta de 10 dígitos, código de provincia (`01–24` o `30`), tercer dígito (`0–5`) y algoritmo de **dígito verificador Módulo 10**.
   - Permite valor `null` exclusivamente para registros históricos antiguos sin cédula, garantizando unicidad (`@unique`) en BD y verificación asíncrona en tiempo real (`GET /api/personas/verificar-cedula/:cedula`).

2. **Persistencia Transaccional Atómica (`$transaction`):**
   - En `backend/src/common/helpers/sacramento-persistence.helper.ts`, cada creación o actualización de sacramento se ejecuta dentro de una transacción de Prisma que resuelve de forma atómica: (a) creación o reutilización de la `Persona` principal y actualización de sus datos, (b) resolución/creación de padre y madre, (c) resolución/creación de padrinos o testigos, (d) `upsert` del `RegistroPago`, y (e) creación/actualización del acta sacramental. Si algo falla, se revierte toda la operación.

3. **Buscadores Instantáneos Multi-Token y Filtro por Libro:**
   - **Frontend:** todas las pantallas implementan búsqueda en vivo con **debounce de 220 ms** y control de concurrencia mediante contador `requestIdRef` (descarta respuestas tardías fuera de orden). Además, los cinco sacramentos incorporan un filtro independiente por número de **Libro**.
   - **Backend:** los servicios dividen la consulta `q` en palabras/tokens (`split(/\s+/)`) y construyen cláusulas `AND` de tokens donde cada palabra busca en `OR` (modo `insensitive`) sobre cédula (limpiando guiones/espacios), apellidos, nombres, libro, folio/página y número de acta (y campos propios como causa/lugar de fallecimiento o cónyuges en matrimonio).

4. **Componentes Reutilizables de Alta Productividad (UX):**
   - **`PersonaPrincipalSection.tsx`:** buscador integrado en los formularios de sacramentos para vincular personas existentes sin duplicarlas, mostrando etiquetas de sus sacramentos previos y bloqueando visualmente si ya posee el sacramento actual.
   - **`PersonaPicker.tsx`:** selector asíncrono de personas (padres, padrinos, testigos, cónyuges) con botón `+` para crear una persona al vuelo mediante modal rápido sin abandonar el formulario.
   - **`MinistroCelebranteField.tsx`:** selector segmentado entre *"Catálogo"* y *"Externo / Histórico"*, con parser automático de títulos (`Pbro.`, `Mons.`, `P.`, `Diác.`, `Rvdo.`) que permite registrar un sacerdote histórico en el catálogo con un clic.
   - **`PagoFormSection.tsx`:** sección reutilizable para gestionar pago, exoneración (ajusta monto a $0 y solicita motivo obligatorio) o estado pendiente.
   - **`FichaDetalleModal.tsx`:** modal estandarizado de consulta que se abre al hacer clic en cualquier fila de tabla, ofreciendo lectura estructurada y acceso directo a *Imprimir Certificado*, *Editar* o *Eliminar*.

5. **Generación de Certificados Oficiales A4 / PDF (`CertificadoPreviewModal.tsx`):**
   - Soporta los **5 formatos oficiales** (*Fe de Bautismo*, *Certificado de Primera Comunión*, *Certificado de Confirmación*, *Acta de Matrimonio Eclesiástico* y *Acta de Defunción*), maquetados con tipografía clásica (`Times New Roman`, `Georgia`, `Courier New` para datos variables), recuadro marginal de Libro/Página/Acta y Registro Civil, y bloque de sello/firma.
   - **Pre-impresión configurable:** permite elegir qué párroco firma, cambiar la fecha de emisión (con parseo manual `YYYY-MM-DD` para evitar desfases de zona horaria UTC-5) y activar/desactivar el **Membrete** (*Sí* para hoja en blanco con escudo de San Pedro, o *Preimpreso* dejando el espacio reservado para papelería física oficial).
   - **Mecanismo técnico:** inyecta el HTML y CSS `@page { size: A4 portrait }` en un `<iframe>` oculto, espera la carga del escudo y dispara `window.print()`, permitiendo imprimir directamente o guardar como PDF con nombre de archivo sugerido automáticamente.

6. **Proceso ETL de Migración Histórica desde Visual FoxPro (`backend/prisma/import-excel.ts`):**
   - Lee el archivo consolidado `Sacramentos_Exportacion.xlsx` con **3,020 registros históricos reales** distribuidos en:
     - `Bautizos`: **2,117** filas
     - `Comunion`: **277** filas
     - `Confirmacion`: **147** filas
     - `Matrimonio`: **290** filas
     - `Defuncion`: **49** filas
     - `Notas_Matrimonio`: **45** filas
     - `Avisos_Matrimonio`: **43** filas
     - `Entrega_Partidas`: **50** filas *(modelo listo en BD, pendiente de módulo UI/API)*
     - `Parroco`: **2** filas
   - **Heurísticas de limpieza implementadas:**
     - Separación inteligente de `APEL_NOM` en apellidos y nombres (reconociendo partículas como `DE`, `DEL`, `LA`, `LAS`, `LOS`, `SAN`, `SANTA`).
     - Separación de múltiples padrinos concatenados en una misma columna (`Y`, `-`, `/`).
     - Parser de meses tolerante a errores tipográficos reales del archivo histórico (`FERB`, `YAYO`, `NOB`, `DIEI`, etc.) y anotación automática en nota marginal cuando una fecha histórica está incompleta.
     - Motor `PersonaResolver` en memoria para deduplicar y cruzar automáticamente a una misma persona a lo largo de sus distintos sacramentos (respetando homónimos).
     - Extracción por expresión regular de la edad del difunto desde observaciones de FoxPro.
     - Diseño **idempotente** mediante llaves compuestas de deduplicación (`libro|folio/pagina|acta|nombre`), permitiendo re-ejecutar el script sin duplicar registros.

---

## 6. Propuesta de Fases para Cronograma del Proyecto

Con base en la arquitectura real y la secuencia de construcción observada en el repositorio, el proyecto puede estructurarse en **7 fases claras** (útiles para diagramas de Gantt, cronogramas académicos/profesionales o planes de trabajo):

| Fase | Nombre de la Fase | Actividades y Entregables Principales |
| :--- | :--- | :--- |
| **Fase 1** | **Levantamiento, Análisis del Sistema Legado y Diseño de BD** | Auditoría de archivos FoxPro (`Sacramen/*.DBF`, `*.FRX`), exportación intermedia a `Sacramentos_Exportacion.xlsx`, normalización a 3FN, diseño de `schema.prisma` (14 modelos, 5 enums) y configuración de PostgreSQL 16 en Docker. |
| **Fase 2** | **Infraestructura Core Backend y Reglas de Negocio Transversales** | Inicialización de NestJS + Prisma, migración inicial (`init_normalizado`), `seed.ts`, validador de cédula ecuatoriana (Módulo 10), filtro global de excepciones Prisma, DTOs compartidos y helper transaccional de persistencia. |
| **Fase 3** | **Catálogos Base, Directorio Central y Utilitarios (Backend + Frontend)** | Inicialización de React + Vite + Ant Design + Axios; módulos de **Personas**, **Párrocos/Sacerdotes**, **Configuración Parroquial y Aranceles**, **Dashboard (KPIs)** y componentes base (`PersonaPicker`, `PersonaPrincipalSection`, `PagoFormSection`). |
| **Fase 4** | **Sacramentos — Etapa 1 (Iniciación Cristiana)** | Implementación completa (API REST + tablas + formularios Drawer + aranceles) de **Bautizos**, **Primera Comunión** (con enlace automático al bautizo) y **Confirmación** (con autocompletado de datos de bautizo previo). |
| **Fase 5** | **Migración Histórica Masiva (ETL) y Experiencia de Consulta** | Desarrollo y ejecución del script ETL idempotente (`import-excel.ts`) para migrar las ~3,000 actas históricas deduplicando personas; implementación de **Ficha de Detalle Modal** (`FichaDetalleModal`) y **buscadores instantáneos multi-token** con debounce y filtro por libro. |
| **Fase 6** | **Sacramentos — Etapa 2 (Matrimonio y Defunciones)** | Implementación completa de **Matrimonio** (3 pestañas: Actas, Notificaciones `NOTMAT` y Avisos `AVIMAT`) y **Defunciones / Exequias** (datos de fallecimiento, edad, causa de muerte, cementerio), integrando sus métricas al Dashboard. |
| **Fase 7** | **Certificados Oficiales PDF/Impresión y Refinamiento UX** | Creación del componente unificado `MinistroCelebranteField` (catálogo vs. histórico con alta rápida), diseño y maquetación fiel de los **5 formatos oficiales en A4/PDF** (`CertificadoPreviewModal` con opción de membrete/preimpreso y firma dinámica), migración incremental de teléfono móvil parroquial (`add_movil_parroquia`) y pruebas integrales de compilación. |

---

## 7. Alcance Actual vs. Evolución Futura (Opcional para Cronograma Extendido)

Para mayor precisión al planificar o presentar el proyecto, conviene distinguir lo que ya está **100% operativo** de posibles **fases futuras (Fase 8 / Post-entrega)**:

- **Ya completado y operativo:** Base de datos normalizada en PostgreSQL 16, API REST completa para los 5 sacramentos + notificaciones/avisos + personas + párrocos + aranceles/configuración, migración histórica desde Excel/FoxPro, buscadores instantáneos multi-token, fichas de detalle y generación de los 5 certificados oficiales en A4/PDF.
- **Preparado en BD o pendiente para futuras iteraciones:**
  1. **Módulo de Entrega de Partidas / Facturación:** el modelo `EntregaPartida` ya existe en Prisma y hay 50 registros históricos en la hoja `Entrega_Partidas` del Excel, pero aún no tiene controlador API ni pantalla en el frontend.
  2. **Seguridad, Autenticación y Roles (RBAC):** el sistema opera actualmente para uso local en secretaría parroquial sin inicio de sesión (JWT / roles como Párroco, Secretaria, Consulta) ni bitácora de auditoría por usuario.
  3. **Reportes Estadísticos y Exportación:** reportes por rango de fechas (mensuales/anuales para la Arquidiócesis), corte de caja de aranceles y exportación directa a Excel desde la interfaz.
  4. **Pruebas Automatizadas y Despliegue en Producción:** suite de pruebas unitarias/E2E (Jest/Playwright) y contenedorización del backend/frontend + estrategia automatizada de respaldos de PostgreSQL.
