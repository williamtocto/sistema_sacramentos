-- AlterTable
ALTER TABLE "avisos_matrimonio" ADD COLUMN     "fechaEmision" DATE,
ADD COLUMN     "parrocoId" INTEGER,
ADD COLUMN     "parroquiaDestino" VARCHAR(150),
ADD COLUMN     "talonNombre" VARCHAR(150),
ADD COLUMN     "talonNumero" VARCHAR(20),
ADD COLUMN     "talonPagina" VARCHAR(20),
ADD COLUMN     "talonParrocoDestino" VARCHAR(150),
ADD COLUMN     "talonParroquia" VARCHAR(150),
ADD COLUMN     "talonTomo" VARCHAR(20);

-- CreateTable
CREATE TABLE "certificados_solteria" (
    "id" SERIAL NOT NULL,
    "tratamientoSolicitante" VARCHAR(20) NOT NULL DEFAULT 'Sr.',
    "solicitante" VARCHAR(150) NOT NULL,
    "tratamientoTestigo1" VARCHAR(20) NOT NULL DEFAULT 'Sr.',
    "testigo1" VARCHAR(150) NOT NULL,
    "tratamientoTestigo2" VARCHAR(20) NOT NULL DEFAULT 'Sr.',
    "testigo2" VARCHAR(150) NOT NULL,
    "parroquiaDomicilio" VARCHAR(120) NOT NULL DEFAULT 'SAN PEDRO DE SAYAUSÍ',
    "aniosDomicilio" VARCHAR(30),
    "estadoCivil" VARCHAR(30) NOT NULL DEFAULT 'SOLTERO',
    "tratamientoPareja" VARCHAR(20) NOT NULL DEFAULT 'Srta.',
    "parejaNombre" VARCHAR(150) NOT NULL,
    "parejaParroquia" VARCHAR(120),
    "impedimentoTexto" VARCHAR(40) NOT NULL DEFAULT 'NO',
    "fechaEmision" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "parrocoId" INTEGER,
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "certificados_solteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificados_matrimonio" (
    "id" SERIAL NOT NULL,
    "matrimonioId" INTEGER,
    "tomo" VARCHAR(20) NOT NULL,
    "folio" VARCHAR(20) NOT NULL,
    "numero" VARCHAR(20) NOT NULL,
    "esposoNombre" VARCHAR(150) NOT NULL,
    "esposaNombre" VARCHAR(150) NOT NULL,
    "parroquiaCelebracion" VARCHAR(150) NOT NULL DEFAULT 'SAN PEDRO DE SAYAUSÍ',
    "fechaMatrimonio" DATE NOT NULL,
    "ministroCelebrante" VARCHAR(150),
    "testigosTexto" VARCHAR(250),
    "padrinosTexto" VARCHAR(250),
    "rcLugar" VARCHAR(120),
    "rcAnio" VARCHAR(15),
    "rcTomo" VARCHAR(20),
    "rcFolio" VARCHAR(20),
    "rcNumero" VARCHAR(20),
    "lugarEmision" VARCHAR(80),
    "fechaEmision" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "parrocoId" INTEGER,
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "certificados_matrimonio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "certificados_solteria_solicitante_idx" ON "certificados_solteria"("solicitante");

-- CreateIndex
CREATE INDEX "certificados_solteria_fechaEmision_idx" ON "certificados_solteria"("fechaEmision");

-- CreateIndex
CREATE INDEX "certificados_matrimonio_esposoNombre_idx" ON "certificados_matrimonio"("esposoNombre");

-- CreateIndex
CREATE INDEX "certificados_matrimonio_esposaNombre_idx" ON "certificados_matrimonio"("esposaNombre");

-- CreateIndex
CREATE INDEX "certificados_matrimonio_fechaMatrimonio_idx" ON "certificados_matrimonio"("fechaMatrimonio");

-- AddForeignKey
ALTER TABLE "avisos_matrimonio" ADD CONSTRAINT "avisos_matrimonio_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificados_solteria" ADD CONSTRAINT "certificados_solteria_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificados_matrimonio" ADD CONSTRAINT "certificados_matrimonio_matrimonioId_fkey" FOREIGN KEY ("matrimonioId") REFERENCES "matrimonios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificados_matrimonio" ADD CONSTRAINT "certificados_matrimonio_parrocoId_fkey" FOREIGN KEY ("parrocoId") REFERENCES "parrocos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
