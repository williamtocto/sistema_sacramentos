-- CreateEnum
CREATE TYPE "Sexo" AS ENUM ('MASCULINO', 'FEMENINO');

-- CreateEnum
CREATE TYPE "RolParticipante" AS ENUM ('PADRINO', 'MADRINA', 'TESTIGO');

-- CreateEnum
CREATE TYPE "TipoTramite" AS ENUM ('BAUTIZO', 'COMUNION', 'CONFIRMACION', 'MATRIMONIO', 'DEFUNCION', 'CERTIFICADO', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoPago" AS ENUM ('PAGADO', 'EXONERADO', 'PENDIENTE');

-- CreateEnum
CREATE TYPE "MetodoPago" AS ENUM ('EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'OTRO');

-- CreateTable
CREATE TABLE "personas" (
    "id" SERIAL NOT NULL,
    "cedula" VARCHAR(13),
    "apellidos" VARCHAR(100) NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "fechaNacimiento" DATE,
    "lugarNacimiento" VARCHAR(120),
    "sexo" "Sexo",
    "telefono" VARCHAR(25),
    "direccion" VARCHAR(200),
    "padreId" INTEGER,
    "madreId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "personas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parrocos" (
    "id" SERIAL NOT NULL,
    "cedula" VARCHAR(13),
    "titulo" VARCHAR(30) NOT NULL DEFAULT 'Pbro.',
    "apellidos" VARCHAR(100) NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "comunidad" VARCHAR(80),
    "telefono" VARCHAR(25),
    "observaciones" TEXT,
    "esParrocoActual" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parrocos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuracion_parroquia" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nombreParroquia" VARCHAR(150) NOT NULL DEFAULT 'Parroquia Eclesiástica San Pedro de Sayausí',
    "arquidiocesis" VARCHAR(120) NOT NULL DEFAULT 'Arquidiócesis de Cuenca',
    "iglesiaPorDefecto" VARCHAR(120) NOT NULL DEFAULT 'San Pedro de Sayausí',
    "parroquiaCivil" VARCHAR(80) NOT NULL DEFAULT 'Sayausí',
    "ciudad" VARCHAR(80) NOT NULL DEFAULT 'Cuenca',
    "pais" VARCHAR(60) NOT NULL DEFAULT 'Ecuador',
    "direccion" VARCHAR(200),
    "telefono" VARCHAR(30),
    "correo" VARCHAR(120),
    "ruc" VARCHAR(13),
    "pieCertificado" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configuracion_parroquia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_arancel" (
    "id" SERIAL NOT NULL,
    "codigo" VARCHAR(30) NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "categoria" "TipoTramite" NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tipos_arancel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_pago" (
    "id" SERIAL NOT NULL,
    "tipoArancelId" INTEGER,
    "estado" "EstadoPago" NOT NULL DEFAULT 'PAGADO',
    "monto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "metodoPago" "MetodoPago" DEFAULT 'EFECTIVO',
    "numeroRecibo" VARCHAR(40),
    "fechaPago" DATE,
    "motivoExoneracion" VARCHAR(255),
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registros_pago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participantes_sacramento" (
    "id" SERIAL NOT NULL,
    "personaId" INTEGER NOT NULL,
    "rol" "RolParticipante" NOT NULL DEFAULT 'PADRINO',
    "orden" INTEGER NOT NULL DEFAULT 1,
    "bautizoId" INTEGER,
    "comunionId" INTEGER,
    "confirmacionId" INTEGER,
    "matrimonioId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "participantes_sacramento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bautizos" (
    "id" SERIAL NOT NULL,
    "personaId" INTEGER NOT NULL,
    "libro" VARCHAR(15) NOT NULL,
    "folio" VARCHAR(15) NOT NULL,
    "numeroActa" VARCHAR(20) NOT NULL,
    "rcAnio" VARCHAR(10),
    "rcTomo" VARCHAR(15),
    "rcFolio" VARCHAR(15),
    "rcActa" VARCHAR(20),
    "rcParroquia" VARCHAR(60),
    "iglesia" VARCHAR(100) NOT NULL DEFAULT 'San Pedro de Sayausí',
    "lugarBautizo" VARCHAR(100) NOT NULL DEFAULT 'Sayausí',
    "fechaBautizo" DATE NOT NULL,
    "ministroId" INTEGER,
    "ministroExterno" VARCHAR(120),
    "parrocoId" INTEGER,
    "notaMarginal" TEXT,
    "pagoId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bautizos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comuniones" (
    "id" SERIAL NOT NULL,
    "personaId" INTEGER NOT NULL,
    "libro" VARCHAR(15) NOT NULL,
    "pagina" VARCHAR(15) NOT NULL,
    "numeroActa" VARCHAR(20) NOT NULL,
    "iglesia" VARCHAR(100) NOT NULL DEFAULT 'San Pedro de Sayausí',
    "lugarComunion" VARCHAR(100) NOT NULL DEFAULT 'Sayausí',
    "fechaComunion" DATE NOT NULL,
    "catequesis" VARCHAR(120),
    "ministroId" INTEGER,
    "ministroExterno" VARCHAR(120),
    "parrocoId" INTEGER,
    "notaMarginal" TEXT,
    "pagoId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "comuniones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "confirmaciones" (
    "id" SERIAL NOT NULL,
    "personaId" INTEGER NOT NULL,
    "libro" VARCHAR(15) NOT NULL,
    "pagina" VARCHAR(15) NOT NULL,
    "numeroActa" VARCHAR(20) NOT NULL,
    "iglesia" VARCHAR(100) NOT NULL DEFAULT 'San Pedro de Sayausí',
    "lugarConfirmacion" VARCHAR(100) NOT NULL DEFAULT 'Sayausí',
    "fechaConfirmacion" DATE NOT NULL,
    "ministroId" INTEGER,
    "obispoMinistro" VARCHAR(150),
    "parrocoId" INTEGER,
    "iglesiaBautizo" VARCHAR(100),
    "lugarBautizo" VARCHAR(100),
    "fechaBautizoRef" DATE,
    "notaMarginal" TEXT,
    "pagoId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "confirmaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matrimonios" (
    "id" SERIAL NOT NULL,
    "esposoId" INTEGER NOT NULL,
    "esposaId" INTEGER NOT NULL,
    "libro" VARCHAR(15) NOT NULL,
    "folio" VARCHAR(15) NOT NULL,
    "numeroActa" VARCHAR(20) NOT NULL,
    "rcAnio" VARCHAR(10),
    "rcTomo" VARCHAR(15),
    "rcFolio" VARCHAR(15),
    "rcActa" VARCHAR(20),
    "rcParroquia" VARCHAR(60),
    "fechaMatrimonio" DATE NOT NULL,
    "ministroId" INTEGER,
    "ministroExterno" VARCHAR(120),
    "parrocoId" INTEGER,
    "notaMarginal" TEXT,
    "pagoId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "matrimonios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificaciones_matrimonio" (
    "id" SERIAL NOT NULL,
    "matrimonioId" INTEGER,
    "contrayente" VARCHAR(120) NOT NULL,
    "conyuge" VARCHAR(120) NOT NULL,
    "padresTexto" VARCHAR(200),
    "iglesiaBautizo" VARCHAR(100),
    "lugarBautizo" VARCHAR(100),
    "fechaBautizo" DATE,
    "tomo" VARCHAR(15),
    "pagina" VARCHAR(15),
    "acta" VARCHAR(20),
    "fechaMatrimonio" DATE,
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificaciones_matrimonio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "avisos_matrimonio" (
    "id" SERIAL NOT NULL,
    "matrimonioId" INTEGER,
    "contrayente" VARCHAR(120) NOT NULL,
    "conyuge" VARCHAR(120) NOT NULL,
    "padresTexto" VARCHAR(200),
    "iglesiaBautizo" VARCHAR(100),
    "lugarBautizo" VARCHAR(100),
    "fechaBautizo" DATE,
    "tomo" VARCHAR(15),
    "folio" VARCHAR(15),
    "numero" VARCHAR(20),
    "lugarMatrimonio" VARCHAR(100),
    "fechaMatrimonio" DATE,
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "avisos_matrimonio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "defunciones" (
    "id" SERIAL NOT NULL,
    "personaId" INTEGER NOT NULL,
    "libro" VARCHAR(15) NOT NULL,
    "folio" VARCHAR(15) NOT NULL,
    "numeroActa" VARCHAR(20) NOT NULL,
    "rcAnio" VARCHAR(10),
    "rcTomo" VARCHAR(15),
    "rcFolio" VARCHAR(15),
    "rcActa" VARCHAR(20),
    "rcParroquia" VARCHAR(60),
    "iglesia" VARCHAR(100) NOT NULL DEFAULT 'San Pedro de Sayausí',
    "lugarCelebracion" VARCHAR(100) NOT NULL DEFAULT 'Sayausí',
    "fechaCelebracion" DATE NOT NULL,
    "lugarFallecimiento" VARCHAR(100),
    "fechaFallecimiento" DATE,
    "edad" INTEGER,
    "causaMuerte" VARCHAR(150),
    "cementerio" VARCHAR(120),
    "ministroId" INTEGER,
    "ministroExterno" VARCHAR(120),
    "parrocoId" INTEGER,
    "notaMarginal" TEXT,
    "pagoId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "defunciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entregas_partidas" (
    "id" SERIAL NOT NULL,
    "numeroFactura" INTEGER,
    "tipoCertificado" "TipoTramite" NOT NULL DEFAULT 'CERTIFICADO',
    "fechaEntrega" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "personaId" INTEGER,
    "parrocoId" INTEGER,
    "lugar" VARCHAR(60),
    "observaciones" TEXT,
    "pagoId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entregas_partidas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "personas_cedula_key" ON "personas"("cedula");

-- CreateIndex
CREATE INDEX "personas_apellidos_nombres_idx" ON "personas"("apellidos", "nombres");

-- CreateIndex
CREATE UNIQUE INDEX "parrocos_cedula_key" ON "parrocos"("cedula");

-- CreateIndex
CREATE INDEX "parrocos_apellidos_nombres_idx" ON "parrocos"("apellidos", "nombres");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_arancel_codigo_key" ON "tipos_arancel"("codigo");

-- CreateIndex
CREATE INDEX "participantes_sacramento_personaId_idx" ON "participantes_sacramento"("personaId");

-- CreateIndex
CREATE INDEX "participantes_sacramento_bautizoId_idx" ON "participantes_sacramento"("bautizoId");

-- CreateIndex
CREATE INDEX "participantes_sacramento_comunionId_idx" ON "participantes_sacramento"("comunionId");

-- CreateIndex
CREATE INDEX "participantes_sacramento_confirmacionId_idx" ON "participantes_sacramento"("confirmacionId");

-- CreateIndex
CREATE INDEX "participantes_sacramento_matrimonioId_idx" ON "participantes_sacramento"("matrimonioId");

-- CreateIndex
CREATE UNIQUE INDEX "bautizos_personaId_key" ON "bautizos"("personaId");

-- CreateIndex
CREATE UNIQUE INDEX "bautizos_pagoId_key" ON "bautizos"("pagoId");

-- CreateIndex
CREATE INDEX "bautizos_libro_folio_numeroActa_idx" ON "bautizos"("libro", "folio", "numeroActa");

-- CreateIndex
CREATE INDEX "bautizos_fechaBautizo_idx" ON "bautizos"("fechaBautizo");

-- CreateIndex
CREATE UNIQUE INDEX "comuniones_personaId_key" ON "comuniones"("personaId");

-- CreateIndex
CREATE UNIQUE INDEX "comuniones_pagoId_key" ON "comuniones"("pagoId");

-- CreateIndex
CREATE INDEX "comuniones_libro_pagina_numeroActa_idx" ON "comuniones"("libro", "pagina", "numeroActa");

-- CreateIndex
CREATE INDEX "comuniones_fechaComunion_idx" ON "comuniones"("fechaComunion");

-- CreateIndex
CREATE UNIQUE INDEX "confirmaciones_personaId_key" ON "confirmaciones"("personaId");

-- CreateIndex
CREATE UNIQUE INDEX "confirmaciones_pagoId_key" ON "confirmaciones"("pagoId");

-- CreateIndex
CREATE INDEX "confirmaciones_libro_pagina_numeroActa_idx" ON "confirmaciones"("libro", "pagina", "numeroActa");

-- CreateIndex
CREATE INDEX "confirmaciones_fechaConfirmacion_idx" ON "confirmaciones"("fechaConfirmacion");

-- CreateIndex
CREATE UNIQUE INDEX "matrimonios_pagoId_key" ON "matrimonios"("pagoId");

-- CreateIndex
CREATE INDEX "matrimonios_libro_folio_numeroActa_idx" ON "matrimonios"("libro", "folio", "numeroActa");

-- CreateIndex
CREATE INDEX "matrimonios_fechaMatrimonio_idx" ON "matrimonios"("fechaMatrimonio");

-- CreateIndex
CREATE UNIQUE INDEX "defunciones_personaId_key" ON "defunciones"("personaId");

-- CreateIndex
CREATE UNIQUE INDEX "defunciones_pagoId_key" ON "defunciones"("pagoId");

-- CreateIndex
CREATE INDEX "defunciones_libro_folio_numeroActa_idx" ON "defunciones"("libro", "folio", "numeroActa");

-- CreateIndex
CREATE INDEX "defunciones_fechaCelebracion_idx" ON "defunciones"("fechaCelebracion");

-- CreateIndex
CREATE UNIQUE INDEX "entregas_partidas_pagoId_key" ON "entregas_partidas"("pagoId");

-- AddForeignKey
ALTER TABLE "personas" ADD CONSTRAINT "personas_padreId_fkey" FOREIGN KEY ("padreId") REFERENCES "personas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personas" ADD CONSTRAINT "personas_madreId_fkey" FOREIGN KEY ("madreId") REFERENCES "personas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_pago" ADD CONSTRAINT "registros_pago_tipoArancelId_fkey" FOREIGN KEY ("tipoArancelId") REFERENCES "tipos_arancel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participantes_sacramento" ADD CONSTRAINT "participantes_sacramento_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participantes_sacramento" ADD CONSTRAINT "participantes_sacramento_bautizoId_fkey" FOREIGN KEY ("bautizoId") REFERENCES "bautizos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participantes_sacramento" ADD CONSTRAINT "participantes_sacramento_comunionId_fkey" FOREIGN KEY ("comunionId") REFERENCES "comuniones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participantes_sacramento" ADD CONSTRAINT "participantes_sacramento_confirmacionId_fkey" FOREIGN KEY ("confirmacionId") REFERENCES "confirmaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participantes_sacramento" ADD CONSTRAINT "participantes_sacramento_matrimonioId_fkey" FOREIGN KEY ("matrimonioId") REFERENCES "matrimonios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bautizos" ADD CONSTRAINT "bautizos_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bautizos" ADD CONSTRAINT "bautizos_ministroId_fkey" FOREIGN KEY ("ministroId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bautizos" ADD CONSTRAINT "bautizos_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bautizos" ADD CONSTRAINT "bautizos_pagoId_fkey" FOREIGN KEY ("pagoId") REFERENCES "registros_pago"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comuniones" ADD CONSTRAINT "comuniones_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comuniones" ADD CONSTRAINT "comuniones_ministroId_fkey" FOREIGN KEY ("ministroId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comuniones" ADD CONSTRAINT "comuniones_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comuniones" ADD CONSTRAINT "comuniones_pagoId_fkey" FOREIGN KEY ("pagoId") REFERENCES "registros_pago"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmaciones" ADD CONSTRAINT "confirmaciones_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmaciones" ADD CONSTRAINT "confirmaciones_ministroId_fkey" FOREIGN KEY ("ministroId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmaciones" ADD CONSTRAINT "confirmaciones_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmaciones" ADD CONSTRAINT "confirmaciones_pagoId_fkey" FOREIGN KEY ("pagoId") REFERENCES "registros_pago"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matrimonios" ADD CONSTRAINT "matrimonios_esposoId_fkey" FOREIGN KEY ("esposoId") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matrimonios" ADD CONSTRAINT "matrimonios_esposaId_fkey" FOREIGN KEY ("esposaId") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matrimonios" ADD CONSTRAINT "matrimonios_ministroId_fkey" FOREIGN KEY ("ministroId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matrimonios" ADD CONSTRAINT "matrimonios_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matrimonios" ADD CONSTRAINT "matrimonios_pagoId_fkey" FOREIGN KEY ("pagoId") REFERENCES "registros_pago"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones_matrimonio" ADD CONSTRAINT "notificaciones_matrimonio_matrimonioId_fkey" FOREIGN KEY ("matrimonioId") REFERENCES "matrimonios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "avisos_matrimonio" ADD CONSTRAINT "avisos_matrimonio_matrimonioId_fkey" FOREIGN KEY ("matrimonioId") REFERENCES "matrimonios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defunciones" ADD CONSTRAINT "defunciones_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defunciones" ADD CONSTRAINT "defunciones_ministroId_fkey" FOREIGN KEY ("ministroId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defunciones" ADD CONSTRAINT "defunciones_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defunciones" ADD CONSTRAINT "defunciones_pagoId_fkey" FOREIGN KEY ("pagoId") REFERENCES "registros_pago"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entregas_partidas" ADD CONSTRAINT "entregas_partidas_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "personas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entregas_partidas" ADD CONSTRAINT "entregas_partidas_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entregas_partidas" ADD CONSTRAINT "entregas_partidas_pagoId_fkey" FOREIGN KEY ("pagoId") REFERENCES "registros_pago"("id") ON DELETE SET NULL ON UPDATE CASCADE;
