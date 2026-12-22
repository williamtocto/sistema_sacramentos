import * as path from 'path';
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import { PrismaClient, RolParticipante } from '@prisma/client';

const prisma = new PrismaClient();

// ============================================================================
// UTILIDADES DE LIMPIEZA Y NORMALIZACIÓN DE DATOS HISTÓRICOS (FOXPRO -> PG)
// ============================================================================

function limpiarTexto(valor: unknown): string | null {
  if (valor === undefined || valor === null) return null;
  const s = String(valor).replace(/\s+/g, ' ').trim();
  return s.length === 0 ? null : s;
}

/**
 * Quita tildes, pasa a mayúsculas y colapsa espacios para comparar nombres sin duplicados.
 */
function claveNombre(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Limpia restos de FoxPro como "JOSE GABRIEL LEON Y" o "MARIA PINTADO Y".
 */
function limpiarNombrePersona(valor: unknown): string | null {
  const s = limpiarTexto(valor);
  if (!s) return null;
  const limpio = s
    .replace(/\s+Y$/i, '')
    .replace(/^Y\s+/i, '')
    .replace(/^[-–—.,:/]+|[-–—.,:/]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
  if (limpio.length < 2 || limpio === 'N/A' || limpio === 'NINGUNO') return null;
  return limpio;
}

/**
 * Divide un nombre completo estilo FoxPro (APEL_NOM) en { apellidos, nombres }.
 * En Ecuador el formato estándar del libro es: APELLIDO1 APELLIDO2 NOMBRE1 NOMBRE2.
 */
function dividirApellidosNombres(nombreCompleto: string): {
  apellidos: string;
  nombres: string;
} {
  const limpio = nombreCompleto.replace(/\s+/g, ' ').trim().toUpperCase();
  const palabras = limpio.split(' ').filter(Boolean);

  if (palabras.length === 0) {
    return { apellidos: 'SIN REGISTRO', nombres: 'SIN REGISTRO' };
  }
  if (palabras.length === 1) {
    return { apellidos: palabras[0], nombres: '—' };
  }
  if (palabras.length === 2) {
    return { apellidos: palabras[0], nombres: palabras[1] };
  }
  if (palabras.length === 3) {
    return {
      apellidos: `${palabras[0]} ${palabras[1]}`,
      nombres: palabras[2],
    };
  }

  // 4 o más palabras: detectar partículas como "DE", "DEL", "DE LA", "DE LOS"
  const particulas = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'SAN', 'SANTA']);
  let corte = 2;
  if (particulas.has(palabras[0]) && palabras.length >= 5) {
    corte = 3;
  } else if (particulas.has(palabras[1]) && palabras.length >= 5) {
    corte = 3;
  }

  return {
    apellidos: palabras.slice(0, corte).join(' '),
    nombres: palabras.slice(corte).join(' '),
  };
}

/**
 * Separa campos donde FoxPro guardó dos padrinos en una sola columna
 * (ej. "LORENZO CHUMBI Y TERESA LEON" o "JESUS CARABAJO - LEONOR SOLIS").
 */
function separarPadrinosTexto(valor: unknown): string[] {
  const limpio = limpiarNombrePersona(valor);
  if (!limpio) return [];

  return limpio
    .split(/\s+Y\s+|\s+-\s+|\s*\/\s*/)
    .map((p) => limpiarNombrePersona(p))
    .filter((p): p is string => Boolean(p));
}

/**
 * Convierte el mes de FoxPro (incluyendo errores tipográficos históricos reales)
 * a número de mes 1..12.
 */
function parseMes(valor: unknown): number | null {
  const raw = limpiarTexto(valor);
  if (!raw) return null;

  const num = Number(raw);
  if (Number.isInteger(num) && num >= 1 && num <= 12) {
    return num;
  }

  const norm = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  if (!norm) return null;

  if (norm.includes('ENE')) return 1;
  if (norm.includes('FEB') || norm.includes('FEF') || norm.includes('FERB') || norm.includes('FREB')) return 2;
  if (norm.includes('MAR')) return 3;
  if (norm.includes('ABR')) return 4;
  if (norm.includes('MAY') || norm === 'YAYO') return 5;
  if (norm.includes('JUN') || norm === 'JU' || norm.includes('JUU')) return 6;
  if (norm.includes('JUL') || norm.includes('JUIL')) return 7;
  if (norm.includes('AGO')) return 8;
  if (norm.includes('SEP') || norm.includes('SET')) return 9;
  if (norm.includes('OCT')) return 10;
  if (norm.includes('NOV') || norm.includes('NOB') || norm.includes('NOC')) return 11;
  if (norm.includes('DIC') || norm.includes('DCI') || norm.includes('DIEI')) return 12;

  return null;
}

function construirFecha(
  diaRaw: unknown,
  mesRaw: unknown,
  anioRaw: unknown,
): { fecha: Date | null; incompleta: boolean; textoOriginal: string } {
  const anio = Number(limpiarTexto(anioRaw) ?? 0);
  const mes = parseMes(mesRaw);
  const diaNum = Number(limpiarTexto(diaRaw) ?? 0);
  const textoOriginal = `${diaRaw ?? '?'}/${mesRaw ?? '?'}/${anioRaw ?? '?'}`;

  if (!Number.isInteger(anio) || anio < 1850 || anio > 2035) {
    return { fecha: null, incompleta: true, textoOriginal };
  }

  const mesFinal = mes ?? 1;
  const maxDiaDelMes = new Date(Date.UTC(anio, mesFinal, 0)).getUTCDate();
  const diaValido =
    Number.isInteger(diaNum) && diaNum >= 1
      ? Math.min(diaNum, maxDiaDelMes)
      : 1;

  const incompleta = !mes || !Number.isInteger(diaNum) || diaNum < 1;
  return {
    fecha: new Date(Date.UTC(anio, mesFinal - 1, diaValido)),
    incompleta,
    textoOriginal,
  };
}

function truncar(valor: string | null, maxLen: number): string | null {
  if (!valor) return null;
  return valor.length > maxLen ? valor.slice(0, maxLen) : valor;
}

// ============================================================================
// CACHÉ DE PERSONAS PARA DEDUPLICACIÓN EN MEMORIA
// ============================================================================

interface PersonaCacheEntry {
  id: number;
  hasBautizo: boolean;
  hasComunion: boolean;
  hasConfirmacion: boolean;
  hasDefuncion: boolean;
  padreId: number | null;
  madreId: number | null;
  fechaNacimiento: Date | null;
  lugarNacimiento: string | null;
}

class PersonaResolver {
  // Mapa claveNombre -> lista de personas con ese nombre (soporta homónimos)
  private byName = new Map<string, PersonaCacheEntry[]>();
  public personasCreadas = 0;
  public personasReutilizadas = 0;

  async inicializarDesdeBD() {
    const existentes = await prisma.persona.findMany({
      include: {
        bautizo: { select: { id: true } },
        comunion: { select: { id: true } },
        confirmacion: { select: { id: true } },
        defuncion: { select: { id: true } },
      },
    });

    for (const p of existentes) {
      const fullKey = claveNombre(`${p.apellidos} ${p.nombres}`);
      const altKey = claveNombre(`${p.nombres} ${p.apellidos}`);
      const entry: PersonaCacheEntry = {
        id: p.id,
        hasBautizo: Boolean(p.bautizo),
        hasComunion: Boolean(p.comunion),
        hasConfirmacion: Boolean(p.confirmacion),
        hasDefuncion: Boolean(p.defuncion),
        padreId: p.padreId,
        madreId: p.madreId,
        fechaNacimiento: p.fechaNacimiento,
        lugarNacimiento: p.lugarNacimiento,
      };
      this.addToIndex(fullKey, entry);
      if (altKey !== fullKey) this.addToIndex(altKey, entry);
    }
  }

  private addToIndex(key: string, entry: PersonaCacheEntry) {
    const list = this.byName.get(key) ?? [];
    if (!list.some((e) => e.id === entry.id)) {
      list.push(entry);
      this.byName.set(key, list);
    }
  }

  /**
   * Busca o crea un familiar / padrino (siempre reutiliza la primera coincidencia exacta de nombre).
   */
  async obtenerOCrearSimple(nombreRaw: unknown): Promise<number | null> {
    const nombre = limpiarNombrePersona(nombreRaw);
    if (!nombre) return null;

    const key = claveNombre(nombre);
    if (!key) return null;

    const existing = this.byName.get(key);
    if (existing && existing.length > 0) {
      this.personasReutilizadas++;
      return existing[0].id;
    }

    const { apellidos, nombres } = dividirApellidosNombres(nombre);
    const creada = await prisma.persona.create({
      data: {
        apellidos: truncar(apellidos, 100)!,
        nombres: truncar(nombres, 100)!,
      },
    });

    const entry: PersonaCacheEntry = {
      id: creada.id,
      hasBautizo: false,
      hasComunion: false,
      hasConfirmacion: false,
      hasDefuncion: false,
      padreId: null,
      madreId: null,
      fechaNacimiento: null,
      lugarNacimiento: null,
    };
    this.addToIndex(key, entry);
    this.addToIndex(claveNombre(`${creada.apellidos} ${creada.nombres}`), entry);
    this.personasCreadas++;
    return creada.id;
  }

  /**
   * Busca o crea la Persona principal de un sacramento.
   * Si ya existe una persona con el mismo nombre (ej. ya bautizada) y aún NO tiene
   * el sacramento actual, la reutiliza y completa datos faltantes (nacimiento/padres).
   */
  async obtenerOCrearPrincipal(params: {
    nombreCompleto: string;
    sacramento: 'bautizo' | 'comunion' | 'confirmacion' | 'defuncion';
    fechaNacimiento: Date | null;
    lugarNacimiento: string | null;
    padreId: number | null;
    madreId: number | null;
  }): Promise<{ id: number; vinculadaExistente: boolean }> {
    const key = claveNombre(params.nombreCompleto);
    const candidatos = this.byName.get(key) ?? [];

    // Buscar un candidato que aún NO tenga este sacramento
    const disponible = candidatos.find((c) => {
      if (params.sacramento === 'bautizo') return !c.hasBautizo;
      if (params.sacramento === 'comunion') return !c.hasComunion;
      if (params.sacramento === 'confirmacion') return !c.hasConfirmacion;
      return !c.hasDefuncion;
    });

    if (disponible) {
      // Completar campos faltantes sin sobrescribir datos ya buenos
      const updateData: Record<string, unknown> = {};
      if (!disponible.fechaNacimiento && params.fechaNacimiento) {
        updateData.fechaNacimiento = params.fechaNacimiento;
        disponible.fechaNacimiento = params.fechaNacimiento;
      }
      if (!disponible.lugarNacimiento && params.lugarNacimiento) {
        updateData.lugarNacimiento = truncar(params.lugarNacimiento, 120);
        disponible.lugarNacimiento = params.lugarNacimiento;
      }
      if (!disponible.padreId && params.padreId && params.padreId !== disponible.id) {
        updateData.padreId = params.padreId;
        disponible.padreId = params.padreId;
      }
      if (!disponible.madreId && params.madreId && params.madreId !== disponible.id) {
        updateData.madreId = params.madreId;
        disponible.madreId = params.madreId;
      }

      if (Object.keys(updateData).length > 0) {
        await prisma.persona.update({
          where: { id: disponible.id },
          data: updateData,
        });
      }

      if (params.sacramento === 'bautizo') disponible.hasBautizo = true;
      if (params.sacramento === 'comunion') disponible.hasComunion = true;
      if (params.sacramento === 'confirmacion') disponible.hasConfirmacion = true;
      if (params.sacramento === 'defuncion') disponible.hasDefuncion = true;

      this.personasReutilizadas++;
      return { id: disponible.id, vinculadaExistente: true };
    }

    const { apellidos, nombres } = dividirApellidosNombres(params.nombreCompleto);
    const creada = await prisma.persona.create({
      data: {
        apellidos: truncar(apellidos, 100)!,
        nombres: truncar(nombres, 100)!,
        fechaNacimiento: params.fechaNacimiento,
        lugarNacimiento: truncar(params.lugarNacimiento, 120),
        padreId: params.padreId,
        madreId: params.madreId,
      },
    });

    const entry: PersonaCacheEntry = {
      id: creada.id,
      hasBautizo: params.sacramento === 'bautizo',
      hasComunion: params.sacramento === 'comunion',
      hasConfirmacion: params.sacramento === 'confirmacion',
      hasDefuncion: params.sacramento === 'defuncion',
      padreId: params.padreId,
      madreId: params.madreId,
      fechaNacimiento: params.fechaNacimiento,
      lugarNacimiento: params.lugarNacimiento,
    };
    this.addToIndex(key, entry);
    this.addToIndex(claveNombre(`${creada.apellidos} ${creada.nombres}`), entry);
    this.personasCreadas++;
    return { id: creada.id, vinculadaExistente: false };
  }
}

// ============================================================================
// PROCESO PRINCIPAL DE IMPORTACIÓN
// ============================================================================

async function main() {
  const customPath = process.argv[2];
  const excelPath = customPath
    ? path.resolve(customPath)
    : path.resolve(__dirname, '../../Sacramentos_Exportacion.xlsx');

  if (!fs.existsSync(excelPath)) {
    console.error(`No se encontró el archivo Excel en: ${excelPath}`);
    process.exit(1);
  }

  console.log(`\nLeyendo archivo Excel: ${excelPath}`);
  const workbook = XLSX.readFile(excelPath, { cellDates: false });
  console.log(`Hojas detectadas: ${workbook.SheetNames.join(', ')}\n`);

  const resolver = new PersonaResolver();
  await resolver.inicializarDesdeBD();

  // --------------------------------------------------------------------------
  // 1. IMPORTAR PÁRROCOS (hoja "Parroco")
  // --------------------------------------------------------------------------
  let parrocosImportados = 0;
  if (workbook.Sheets['Parroco']) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets['Parroco'],
      { defval: '' },
    );
    for (const row of rows) {
      const nombreRaw = limpiarNombrePersona(row['APE_PAR']);
      if (!nombreRaw) continue;
      const { apellidos, nombres } = dividirApellidosNombres(nombreRaw);
      const existe = await prisma.parroco.findFirst({
        where: {
          apellidos: { equals: apellidos, mode: 'insensitive' },
          nombres: { equals: nombres, mode: 'insensitive' },
        },
      });
      if (!existe) {
        const codPar = limpiarTexto(row['COD_PAR']);
        await prisma.parroco.create({
          data: {
            titulo: 'Pbro.',
            apellidos: truncar(apellidos, 100)!,
            nombres: truncar(nombres, 100)!,
            comunidad: truncar(limpiarTexto(row['COM_PAR'])?.toUpperCase() ?? null, 80),
            telefono: truncar(limpiarTexto(row['TEL_PAR']), 25),
            observaciones: [
              limpiarTexto(row['OBS_PAR']),
              codPar ? `Código FoxPro: ${codPar}` : null,
            ]
              .filter(Boolean)
              .join(' · ') || null,
            activo: true,
          },
        });
        parrocosImportados++;
      }
    }
  }
  console.log(`[1/4] Párrocos nuevos importados: ${parrocosImportados}`);

  // --------------------------------------------------------------------------
  // 2. IMPORTAR BAUTIZOS (hoja "Bautizos")
  // --------------------------------------------------------------------------
  const statsBautizos = {
    importados: 0,
    omitidosExistentes: 0,
    fechasIncompletas: 0,
  };

  if (workbook.Sheets['Bautizos']) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets['Bautizos'],
      { defval: '' },
    );

    // Cargar llaves existentes para idempotencia rápida
    const existentes = await prisma.bautizo.findMany({
      select: {
        libro: true,
        folio: true,
        numeroActa: true,
        persona: { select: { apellidos: true, nombres: true } },
      },
    });
    const bautizosSet = new Set(
      existentes.map(
        (b) =>
          `${b.libro}|${b.folio}|${b.numeroActa}|${claveNombre(
            `${b.persona.apellidos} ${b.persona.nombres}`,
          )}`,
      ),
    );

    console.log(`[2/4] Importando ${rows.length} registros de Bautizos...`);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const nombre = limpiarNombrePersona(r['APEL_NOM']);
      if (!nombre) continue;

      const libro = truncar(limpiarTexto(r['LIBRO']) ?? 'S/N', 15)!;
      const folio = truncar(limpiarTexto(r['FOLIO']) ?? 'S/N', 15)!;
      const numeroActa = truncar(limpiarTexto(r['NÚMERO']) ?? limpiarTexto(r['NUMERO']) ?? 'S/N', 20)!;
      const dedupKey = `${libro}|${folio}|${numeroActa}|${claveNombre(nombre)}`;

      if (bautizosSet.has(dedupKey)) {
        statsBautizos.omitidosExistentes++;
        continue;
      }

      const fechaBau = construirFecha(r['DIA_BAU'], r['MES_BAU'], r['AÑO_BAU']);
      const fechaNac = construirFecha(r['DIA_NAC'], r['MES_NAC'], r['AÑO_NAC']);
      if (!fechaBau.fecha) statsBautizos.fechasIncompletas++;

      const padreId = await resolver.obtenerOCrearSimple(r['PAPA']);
      const madreId = await resolver.obtenerOCrearSimple(r['MAMA']);

      const { id: personaId } = await resolver.obtenerOCrearPrincipal({
        nombreCompleto: nombre,
        sacramento: 'bautizo',
        fechaNacimiento: fechaNac.fecha,
        lugarNacimiento: limpiarTexto(r['LUG_NAC'])?.toUpperCase() ?? null,
        padreId,
        madreId,
      });

      // Padrinos (PAD_UNO .. PAD_CUAT)
      const padrinosNombres = [
        ...separarPadrinosTexto(r['PAD_UNO']),
        ...separarPadrinosTexto(r['PAD_DOS']),
        ...separarPadrinosTexto(r['PAD_TRES']),
        ...separarPadrinosTexto(r['PAD_CUAT']),
      ];

      const padrinosCreate: Array<{
        personaId: number;
        rol: RolParticipante;
        orden: number;
      }> = [];
      for (let pIdx = 0; pIdx < padrinosNombres.length; pIdx++) {
        const padId = await resolver.obtenerOCrearSimple(padrinosNombres[pIdx]);
        if (padId) {
          padrinosCreate.push({
            personaId: padId,
            rol: RolParticipante.PADRINO,
            orden: pIdx + 1,
          });
        }
      }

      const notasPartes = [
        limpiarTexto(r['OBS_BAU']),
        !fechaBau.fecha
          ? `[Migración FoxPro: fecha de bautizo incompleta (${fechaBau.textoOriginal})]`
          : null,
      ].filter(Boolean);

      await prisma.bautizo.create({
        data: {
          personaId,
          libro,
          folio,
          numeroActa,
          rcAnio: truncar(limpiarTexto(r['AÑO']), 10),
          rcTomo: truncar(limpiarTexto(r['TOMO']), 15),
          rcFolio: truncar(limpiarTexto(r['FOLIO_R']), 15),
          rcActa: truncar(limpiarTexto(r['ACTA']), 20),
          rcParroquia: truncar(limpiarTexto(r['PARROQUIA'])?.toUpperCase() ?? null, 60),
          iglesia: truncar(
            (limpiarTexto(r['IGLESIA']) ?? 'SAN PEDRO DE SAYAUSÍ').toUpperCase(),
            100,
          )!,
          lugarBautizo: truncar(
            (limpiarTexto(r['LUG_BAU']) ?? 'SAYAUSÍ').toUpperCase(),
            100,
          )!,
          fechaBautizo: fechaBau.fecha ?? new Date(Date.UTC(1900, 0, 1)),
          ministroExterno: truncar(limpiarTexto(r['SAC_BAU'])?.toUpperCase() ?? null, 120),
          notaMarginal: notasPartes.length > 0 ? notasPartes.join('\n') : null,
          padrinos: padrinosCreate.length > 0 ? { create: padrinosCreate } : undefined,
        },
      });

      bautizosSet.add(dedupKey);
      statsBautizos.importados++;

      if ((i + 1) % 300 === 0) {
        console.log(`   ... ${i + 1}/${rows.length} bautizos procesados`);
      }
    }
  }
  console.log(
    `   -> Bautizos importados: ${statsBautizos.importados} | Omitidos (ya existían): ${statsBautizos.omitidosExistentes} | Fechas incompletas: ${statsBautizos.fechasIncompletas}`,
  );

  // --------------------------------------------------------------------------
  // 3. IMPORTAR PRIMERA COMUNIÓN (hoja "Comunion")
  // --------------------------------------------------------------------------
  const statsComunion = {
    importados: 0,
    vinculadosPersonaExistente: 0,
    omitidosExistentes: 0,
    fechasIncompletas: 0,
  };

  if (workbook.Sheets['Comunion']) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets['Comunion'],
      { defval: '' },
    );

    const existentes = await prisma.comunion.findMany({
      select: {
        libro: true,
        pagina: true,
        numeroActa: true,
        persona: { select: { apellidos: true, nombres: true } },
      },
    });
    const comunionSet = new Set(
      existentes.map(
        (c) =>
          `${c.libro}|${c.pagina}|${c.numeroActa}|${claveNombre(
            `${c.persona.apellidos} ${c.persona.nombres}`,
          )}`,
      ),
    );

    console.log(`[3/4] Importando ${rows.length} registros de Primera Comunión...`);
    for (const r of rows) {
      const nombre = limpiarNombrePersona(r['APEL_NOM']);
      if (!nombre) continue;

      const libro = truncar(limpiarTexto(r['LIBRO']) ?? 'S/N', 15)!;
      const pagina = truncar(limpiarTexto(r['PAGINA']) ?? 'S/N', 15)!;
      const numeroActa = truncar(limpiarTexto(r['ACTA']) ?? 'S/N', 20)!;
      const dedupKey = `${libro}|${pagina}|${numeroActa}|${claveNombre(nombre)}`;

      if (comunionSet.has(dedupKey)) {
        statsComunion.omitidosExistentes++;
        continue;
      }

      const fechaCom = construirFecha(r['DIA_COM'], r['MES_COM'], r['AÑO_COM']);
      const fechaNac = construirFecha(r['DIA_NAC'], r['MES_NAC'], r['AÑO_NAC']);
      if (!fechaCom.fecha) statsComunion.fechasIncompletas++;

      const padreId = await resolver.obtenerOCrearSimple(r['PAPA']);
      const madreId = await resolver.obtenerOCrearSimple(r['MAMA']);

      const { id: personaId, vinculadaExistente } = await resolver.obtenerOCrearPrincipal({
        nombreCompleto: nombre,
        sacramento: 'comunion',
        fechaNacimiento: fechaNac.fecha,
        lugarNacimiento: limpiarTexto(r['LUG_NAC'])?.toUpperCase() ?? null,
        padreId,
        madreId,
      });

      if (vinculadaExistente) statsComunion.vinculadosPersonaExistente++;

      const padrinosCreate: Array<{
        personaId: number;
        rol: RolParticipante;
        orden: number;
      }> = [];

      const padrinoId = await resolver.obtenerOCrearSimple(r['PADRINO']);
      if (padrinoId) {
        padrinosCreate.push({ personaId: padrinoId, rol: RolParticipante.PADRINO, orden: 1 });
      }
      const madrinaId = await resolver.obtenerOCrearSimple(r['MADRINA']);
      if (madrinaId) {
        padrinosCreate.push({ personaId: madrinaId, rol: RolParticipante.MADRINA, orden: 2 });
      }

      const notasPartes = [
        limpiarTexto(r['OBS_BAU']),
        !fechaCom.fecha
          ? `[Migración FoxPro: fecha de comunión incompleta (${fechaCom.textoOriginal})]`
          : null,
      ].filter(Boolean);

      await prisma.comunion.create({
        data: {
          personaId,
          libro,
          pagina,
          numeroActa,
          iglesia: truncar(
            (limpiarTexto(r['IGL_COM']) ?? 'SAN PEDRO DE SAYAUSÍ').toUpperCase(),
            100,
          )!,
          lugarComunion: truncar(
            (limpiarTexto(r['LUG_COM']) ?? 'SAYAUSÍ').toUpperCase(),
            100,
          )!,
          fechaComunion: fechaCom.fecha ?? new Date(Date.UTC(1900, 0, 1)),
          catequesis: truncar(limpiarTexto(r['CAT_COM'])?.toUpperCase() ?? null, 120),
          ministroExterno: truncar(limpiarTexto(r['SAC_COM'])?.toUpperCase() ?? null, 120),
          notaMarginal: notasPartes.length > 0 ? notasPartes.join('\n') : null,
          padrinos: padrinosCreate.length > 0 ? { create: padrinosCreate } : undefined,
        },
      });

      comunionSet.add(dedupKey);
      statsComunion.importados++;
    }
  }
  console.log(
    `   -> Comuniones importadas: ${statsComunion.importados} (vinculadas a persona ya existente: ${statsComunion.vinculadosPersonaExistente}) | Omitidas: ${statsComunion.omitidosExistentes}`,
  );

  // --------------------------------------------------------------------------
  // 4. IMPORTAR CONFIRMACIONES (hoja "Confirmacion")
  // --------------------------------------------------------------------------
  const statsConfirmacion = {
    importados: 0,
    vinculadosPersonaExistente: 0,
    omitidosExistentes: 0,
    fechasIncompletas: 0,
  };

  if (workbook.Sheets['Confirmacion']) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets['Confirmacion'],
      { defval: '' },
    );

    const existentes = await prisma.confirmacion.findMany({
      select: {
        libro: true,
        pagina: true,
        numeroActa: true,
        persona: { select: { apellidos: true, nombres: true } },
      },
    });
    const confirmacionSet = new Set(
      existentes.map(
        (c) =>
          `${c.libro}|${c.pagina}|${c.numeroActa}|${claveNombre(
            `${c.persona.apellidos} ${c.persona.nombres}`,
          )}`,
      ),
    );

    console.log(`[4/4] Importando ${rows.length} registros de Confirmación...`);
    for (const r of rows) {
      const nombre = limpiarNombrePersona(r['APEL_NOM']);
      if (!nombre) continue;

      const libro = truncar(limpiarTexto(r['LIBRO']) ?? 'S/N', 15)!;
      const pagina = truncar(limpiarTexto(r['PAGINA']) ?? 'S/N', 15)!;
      const numeroActa = truncar(limpiarTexto(r['ACTA']) ?? 'S/N', 20)!;
      const dedupKey = `${libro}|${pagina}|${numeroActa}|${claveNombre(nombre)}`;

      if (confirmacionSet.has(dedupKey)) {
        statsConfirmacion.omitidosExistentes++;
        continue;
      }

      const fechaCon = construirFecha(r['DIA_CON'], r['MES_CON'], r['AÑO_CON']);
      const fechaBau = construirFecha(r['DIA_BAU'], r['MES_BAU'], r['AÑO_BAU']);
      const fechaNac = construirFecha(r['DIA_NAC'], r['MES_NAC'], r['AÑO_NAC']);
      if (!fechaCon.fecha) statsConfirmacion.fechasIncompletas++;

      const padreId = await resolver.obtenerOCrearSimple(r['PAPA']);
      const madreId = await resolver.obtenerOCrearSimple(r['MAMA']);

      const { id: personaId, vinculadaExistente } = await resolver.obtenerOCrearPrincipal({
        nombreCompleto: nombre,
        sacramento: 'confirmacion',
        fechaNacimiento: fechaNac.fecha,
        lugarNacimiento: limpiarTexto(r['LUG_NAC'])?.toUpperCase() ?? null,
        padreId,
        madreId,
      });

      if (vinculadaExistente) statsConfirmacion.vinculadosPersonaExistente++;

      const padrinosNombres = separarPadrinosTexto(r['PADRINOS']);
      const padrinosCreate: Array<{
        personaId: number;
        rol: RolParticipante;
        orden: number;
      }> = [];
      for (let pIdx = 0; pIdx < padrinosNombres.length; pIdx++) {
        const padId = await resolver.obtenerOCrearSimple(padrinosNombres[pIdx]);
        if (padId) {
          padrinosCreate.push({
            personaId: padId,
            rol: RolParticipante.PADRINO,
            orden: pIdx + 1,
          });
        }
      }

      const notasPartes = [
        limpiarTexto(r['OBS_CON']),
        !fechaCon.fecha
          ? `[Migración FoxPro: fecha de confirmación incompleta (${fechaCon.textoOriginal})]`
          : null,
      ].filter(Boolean);

      await prisma.confirmacion.create({
        data: {
          personaId,
          libro,
          pagina,
          numeroActa,
          iglesia: truncar(
            (limpiarTexto(r['IGL_CON']) ?? 'SAN PEDRO DE SAYAUSÍ').toUpperCase(),
            100,
          )!,
          lugarConfirmacion: truncar(
            (limpiarTexto(r['LUG_CON']) ?? 'SAYAUSÍ').toUpperCase(),
            100,
          )!,
          fechaConfirmacion: fechaCon.fecha ?? new Date(Date.UTC(1900, 0, 1)),
          obispoMinistro: truncar(limpiarTexto(r['OBISPO'])?.toUpperCase() ?? null, 150),
          iglesiaBautizo: truncar(limpiarTexto(r['IGL_BAU'])?.toUpperCase() ?? null, 100),
          lugarBautizo: truncar(limpiarTexto(r['LUG_BAU'])?.toUpperCase() ?? null, 100),
          fechaBautizoRef: fechaBau.fecha,
          notaMarginal: notasPartes.length > 0 ? notasPartes.join('\n') : null,
          padrinos: padrinosCreate.length > 0 ? { create: padrinosCreate } : undefined,
        },
      });

      confirmacionSet.add(dedupKey);
      statsConfirmacion.importados++;
    }
  }
  console.log(
    `   -> Confirmaciones importadas: ${statsConfirmacion.importados} (vinculadas a persona ya existente: ${statsConfirmacion.vinculadosPersonaExistente}) | Omitidas: ${statsConfirmacion.omitidosExistentes}`,
  );

  // --------------------------------------------------------------------------
  // 5. IMPORTAR MATRIMONIOS (hoja "Matrimonio" - ACTMAT.DBF)
  // --------------------------------------------------------------------------
  const statsMatrimonio = {
    importados: 0,
    omitidosExistentes: 0,
    fechasIncompletas: 0,
  };

  if (workbook.Sheets['Matrimonio']) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets['Matrimonio'],
      { defval: '' },
    );

    const existentes = await prisma.matrimonio.findMany({
      select: {
        libro: true,
        folio: true,
        numeroActa: true,
        esposo: { select: { apellidos: true, nombres: true } },
      },
    });
    const matSet = new Set(
      existentes.map(
        (m) =>
          `${m.libro}|${m.folio}|${m.numeroActa}|${claveNombre(
            `${m.esposo.apellidos} ${m.esposo.nombres}`,
          )}`,
      ),
    );

    console.log(`[5/8] Importando ${rows.length} actas de Matrimonio...`);
    for (const r of rows) {
      const esposoNombre = limpiarNombrePersona(r['ESPOSO']);
      const esposaNombre = limpiarNombrePersona(r['ESPOSA']);
      if (!esposoNombre || !esposaNombre) continue;

      const libro = truncar(limpiarTexto(r['LIBRO']) ?? 'S/N', 15)!;
      const folio = truncar(limpiarTexto(r['FOLIO']) ?? 'S/N', 15)!;
      const numeroActa = truncar(limpiarTexto(r['NÚMERO']) ?? limpiarTexto(r['NUMERO']) ?? 'S/N', 20)!;
      const dedupKey = `${libro}|${folio}|${numeroActa}|${claveNombre(esposoNombre)}`;

      if (matSet.has(dedupKey)) {
        statsMatrimonio.omitidosExistentes++;
        continue;
      }

      const fechaMat = construirFecha(r['DIA_MAT'], r['MES_MAT'], r['AÑO_MAT']);
      if (!fechaMat.fecha) statsMatrimonio.fechasIncompletas++;

      const esposoId = await resolver.obtenerOCrearSimple(esposoNombre);
      const esposaId = await resolver.obtenerOCrearSimple(esposaNombre);
      if (!esposoId || !esposaId || esposoId === esposaId) continue;

      // Testigos y Padrinos (TEST_UNO, TEST_DOS)
      const participantesCreate: Array<{
        personaId: number;
        rol: RolParticipante;
        orden: number;
      }> = [];

      const testUnoStr = limpiarTexto(r['TEST_UNO']);
      const testDosStr = limpiarTexto(r['TEST_DOS']);
      const bloques = [
        { raw: testUnoStr, esPadrino: Boolean(testUnoStr && /PADRIN/i.test(testUnoStr)) },
        { raw: testDosStr, esPadrino: Boolean(testDosStr && /PADRIN/i.test(testDosStr)) },
      ];

      let orden = 1;
      for (const b of bloques) {
        if (!b.raw) continue;
        const sinPrefijo = b.raw.replace(/^PADRINOS?\s*:?\s*/i, '');
        const nombres = separarPadrinosTexto(sinPrefijo);
        for (const n of nombres) {
          const pid = await resolver.obtenerOCrearSimple(n);
          if (pid) {
            participantesCreate.push({
              personaId: pid,
              rol: b.esPadrino ? RolParticipante.PADRINO : RolParticipante.TESTIGO,
              orden: orden++,
            });
          }
        }
      }

      const notasPartes = [
        limpiarTexto(r['OBS_MAT']),
        !fechaMat.fecha
          ? `[Migración FoxPro: fecha de matrimonio incompleta (${fechaMat.textoOriginal})]`
          : null,
      ].filter(Boolean);

      await prisma.matrimonio.create({
        data: {
          esposoId,
          esposaId,
          libro,
          folio,
          numeroActa,
          rcAnio: truncar(limpiarTexto(r['AÑO']), 10),
          rcTomo: truncar(limpiarTexto(r['TOMO']), 15),
          rcFolio: truncar(limpiarTexto(r['FOLIO_R']), 15),
          rcActa: truncar(limpiarTexto(r['ACTA']), 20),
          rcParroquia: truncar(limpiarTexto(r['PARROQUIA'])?.toUpperCase() ?? null, 60),
          fechaMatrimonio: fechaMat.fecha ?? new Date(Date.UTC(1900, 0, 1)),
          ministroExterno: truncar(limpiarTexto(r['SAC_MAT'])?.toUpperCase() ?? null, 120),
          notaMarginal: notasPartes.length > 0 ? notasPartes.join('\n') : null,
          participantes:
            participantesCreate.length > 0 ? { create: participantesCreate } : undefined,
        },
      });

      matSet.add(dedupKey);
      statsMatrimonio.importados++;
    }
  }
  console.log(
    `   -> Matrimonios importados: ${statsMatrimonio.importados} | Omitidos: ${statsMatrimonio.omitidosExistentes}`,
  );

  // --------------------------------------------------------------------------
  // 6. IMPORTAR NOTAS DE MATRIMONIO (hoja "Notas_Matrimonio" - NOTMAT.DBF)
  // --------------------------------------------------------------------------
  let notasMatImportadas = 0;
  if (workbook.Sheets['Notas_Matrimonio']) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets['Notas_Matrimonio'],
      { defval: '' },
    );
    const existentes = await prisma.notificacionMatrimonio.findMany({
      select: { contrayente: true, conyuge: true },
    });
    const setNot = new Set(
      existentes.map((n) => `${claveNombre(n.contrayente)}|${claveNombre(n.conyuge)}`),
    );

    console.log(`[6/8] Importando ${rows.length} Notificaciones de Matrimonio...`);
    for (const r of rows) {
      const contrayente = limpiarNombrePersona(r['APE_NOM1']);
      const conyuge = limpiarNombrePersona(r['APE_NOM2']);
      if (!contrayente || !conyuge) continue;
      const key = `${claveNombre(contrayente)}|${claveNombre(conyuge)}`;
      if (setNot.has(key)) continue;

      const padresTexto = [limpiarNombrePersona(r['PADRES1']), limpiarNombrePersona(r['PADRES2'])]
        .filter(Boolean)
        .join(' Y ');
      const fechaBau = construirFecha(r['DIA_BAU'], r['MES_BAU'], r['AÑO_BAU']);
      const fechaMat = construirFecha(r['DIA_MAT'], r['MES_MAT'], r['AÑO_MAT']);

      await prisma.notificacionMatrimonio.create({
        data: {
          contrayente: truncar(contrayente, 120)!,
          conyuge: truncar(conyuge, 120)!,
          padresTexto: truncar(padresTexto || null, 200),
          iglesiaBautizo: truncar(limpiarTexto(r['IGL_BAU'])?.toUpperCase() ?? null, 100),
          lugarBautizo: truncar(limpiarTexto(r['LUG_BAU'])?.toUpperCase() ?? null, 100),
          fechaBautizo: fechaBau.fecha,
          tomo: truncar(limpiarTexto(r['TOMO']), 15),
          pagina: truncar(limpiarTexto(r['PAGINA']), 15),
          acta: truncar(limpiarTexto(r['ACTA']), 20),
          fechaMatrimonio: fechaMat.fecha,
          observaciones: limpiarTexto(r['OBS_NOT']),
        },
      });
      setNot.add(key);
      notasMatImportadas++;
    }
  }
  console.log(`   -> Notificaciones de Matrimonio importadas: ${notasMatImportadas}`);

  // --------------------------------------------------------------------------
  // 7. IMPORTAR AVISOS DE MATRIMONIO (hoja "Avisos_Matrimonio" - AVIMAT.DBF)
  // --------------------------------------------------------------------------
  let avisosMatImportados = 0;
  if (workbook.Sheets['Avisos_Matrimonio']) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets['Avisos_Matrimonio'],
      { defval: '' },
    );
    const existentes = await prisma.avisoMatrimonio.findMany({
      select: { contrayente: true, conyuge: true },
    });
    const setAvi = new Set(
      existentes.map((a) => `${claveNombre(a.contrayente)}|${claveNombre(a.conyuge)}`),
    );

    console.log(`[7/8] Importando ${rows.length} Avisos de Matrimonio...`);
    for (const r of rows) {
      const contrayente = limpiarNombrePersona(r['APE_NOM1']);
      const conyuge = limpiarNombrePersona(r['APE_NOM2']);
      if (!contrayente || !conyuge) continue;
      const key = `${claveNombre(contrayente)}|${claveNombre(conyuge)}`;
      if (setAvi.has(key)) continue;

      const padresTexto = [limpiarNombrePersona(r['PADRES1']), limpiarNombrePersona(r['PADRES2'])]
        .filter(Boolean)
        .join(' Y ');
      const fechaBau = construirFecha(r['DIA_BAU'], r['MES_BAU'], r['AÑO_BAU']);
      const fechaMat = construirFecha(r['DIA_MAT'], r['MES_MAT'], r['AÑO_MAT']);

      await prisma.avisoMatrimonio.create({
        data: {
          contrayente: truncar(contrayente, 120)!,
          conyuge: truncar(conyuge, 120)!,
          padresTexto: truncar(padresTexto || null, 200),
          iglesiaBautizo: truncar(limpiarTexto(r['IGL_BAU'])?.toUpperCase() ?? null, 100),
          lugarBautizo: truncar(limpiarTexto(r['LUG_BAU'])?.toUpperCase() ?? null, 100),
          fechaBautizo: fechaBau.fecha,
          tomo: truncar(limpiarTexto(r['TOMO']), 15),
          folio: truncar(limpiarTexto(r['FOLIO']), 15),
          numero: truncar(limpiarTexto(r['NUMERO']), 20),
          lugarMatrimonio: truncar(limpiarTexto(r['LUG_MAT'])?.toUpperCase() ?? null, 100),
          fechaMatrimonio: fechaMat.fecha,
          observaciones: limpiarTexto(r['OBS_NOT']),
        },
      });
      setAvi.add(key);
      avisosMatImportados++;
    }
  }
  console.log(`   -> Avisos de Matrimonio importados: ${avisosMatImportados}`);

  // --------------------------------------------------------------------------
  // 8. IMPORTAR DEFUNCIONES (hoja "Defuncion" - defunc.DBF)
  // --------------------------------------------------------------------------
  const statsDefuncion = {
    importados: 0,
    vinculadosPersonaExistente: 0,
    omitidosExistentes: 0,
  };

  if (workbook.Sheets['Defuncion']) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets['Defuncion'],
      { defval: '' },
    );

    const existentes = await prisma.defuncion.findMany({
      select: {
        libro: true,
        folio: true,
        numeroActa: true,
        persona: { select: { apellidos: true, nombres: true } },
      },
    });
    const defSet = new Set(
      existentes.map(
        (d) =>
          `${d.libro}|${d.folio}|${d.numeroActa}|${claveNombre(
            `${d.persona.apellidos} ${d.persona.nombres}`,
          )}`,
      ),
    );

    console.log(`[8/8] Importando ${rows.length} actas de Defunción...`);
    for (const r of rows) {
      const nombre = limpiarNombrePersona(r['APEL_NOM']);
      if (!nombre) continue;

      const libro = truncar(limpiarTexto(r['LIBRO']) ?? 'S/N', 15)!;
      const folio = truncar(limpiarTexto(r['FOLIO']) ?? 'S/N', 15)!;
      const numeroActa = truncar(limpiarTexto(r['NÚMERO']) ?? limpiarTexto(r['NUMERO']) ?? 'S/N', 20)!;
      const dedupKey = `${libro}|${folio}|${numeroActa}|${claveNombre(nombre)}`;

      if (defSet.has(dedupKey)) {
        statsDefuncion.omitidosExistentes++;
        continue;
      }

      const fechaCel = construirFecha(r['DIA_CEL'], r['MES_CEL'], r['AÑO_CEL']);
      const fechaFal = construirFecha(r['DIA_FAL'], r['MES_FAL'], r['AÑO_FAL']);
      const fechaNac = construirFecha(r['DIA_NAC'], r['MES_NAC'], r['AÑO_NAC']);

      const { id: personaId, vinculadaExistente } = await resolver.obtenerOCrearPrincipal({
        nombreCompleto: nombre,
        sacramento: 'defuncion',
        fechaNacimiento: fechaNac.fecha,
        lugarNacimiento: limpiarTexto(r['LUG_NAC'])?.toUpperCase() ?? null,
        padreId: null,
        madreId: null,
      });

      if (vinculadaExistente) statsDefuncion.vinculadosPersonaExistente++;

      const obs = limpiarTexto(r['OBS_FAL']);
      // Extraer edad si aparece en observaciones (ej. "82 AÑOS")
      const edadMatch = obs?.match(/(\d{1,3})\s*A[ÑN]OS/i);
      const edadExtraida = edadMatch ? parseInt(edadMatch[1], 10) : null;

      await prisma.defuncion.create({
        data: {
          personaId,
          libro,
          folio,
          numeroActa,
          rcAnio: truncar(limpiarTexto(r['AÑO']), 10),
          rcTomo: truncar(limpiarTexto(r['TOMO']), 15),
          rcFolio: truncar(limpiarTexto(r['FOLIO_R']), 15),
          rcActa: truncar(limpiarTexto(r['ACTA']), 20),
          rcParroquia: truncar(limpiarTexto(r['PARROQUIA'])?.toUpperCase() ?? null, 60),
          iglesia: truncar(
            (limpiarTexto(r['IGLESIA']) ?? 'SAN PEDRO DE SAYAUSÍ').toUpperCase(),
            100,
          )!,
          lugarCelebracion: truncar(
            (limpiarTexto(r['LUG_CEL']) ?? 'SAYAUSÍ').toUpperCase(),
            100,
          )!,
          fechaCelebracion: fechaCel.fecha ?? fechaFal.fecha ?? new Date(Date.UTC(1900, 0, 1)),
          lugarFallecimiento: truncar(limpiarTexto(r['LUG_FAL'])?.toUpperCase() ?? null, 100),
          fechaFallecimiento: fechaFal.fecha,
          edad: edadExtraida !== null && edadExtraida <= 130 ? edadExtraida : null,
          ministroExterno: truncar(limpiarTexto(r['SAC_CEL'])?.toUpperCase() ?? null, 120),
          notaMarginal: obs,
        },
      });

      defSet.add(dedupKey);
      statsDefuncion.importados++;
    }
  }
  console.log(
    `   -> Defunciones importadas: ${statsDefuncion.importados} (vinculadas a persona existente: ${statsDefuncion.vinculadosPersonaExistente}) | Omitidas: ${statsDefuncion.omitidosExistentes}`,
  );

  // --------------------------------------------------------------------------
  // RESUMEN FINAL
  // --------------------------------------------------------------------------
  console.log('\n=======================================================');
  console.log('IMPORTACIÓN COMPLETADA EXITOSAMENTE');
  console.log('=======================================================');
  console.log(`Personas nuevas creadas:          ${resolver.personasCreadas}`);
  console.log(`Referencias de personas reunidas: ${resolver.personasReutilizadas}`);
  console.log(`Bautizos importados:              ${statsBautizos.importados}`);
  console.log(`Comuniones importadas:            ${statsComunion.importados}`);
  console.log(`Confirmaciones importadas:        ${statsConfirmacion.importados}`);
  console.log(`Matrimonios importados:           ${statsMatrimonio.importados}`);
  console.log(`Notificaciones Matrimonio:        ${notasMatImportadas}`);
  console.log(`Avisos Matrimonio:                ${avisosMatImportados}`);
  console.log(`Defunciones importadas:           ${statsDefuncion.importados}`);
  console.log(`Párrocos nuevos importados:       ${parrocosImportados}`);
  console.log('=======================================================\n');
}

main()
  .catch((err) => {
    console.error('Error durante la importación:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
