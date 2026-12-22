import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateAvisoMatrimonioDto,
  CreateMatrimonioDto,
  CreateNotificacionMatrimonioDto,
  UpdateAvisoMatrimonioDto,
  UpdateMatrimonioDto,
  UpdateNotificacionMatrimonioDto,
} from './dto/matrimonio.dto';
import {
  cleanText,
  parseOptionalDate,
  resolverParticipantes,
  resolverPersonaPrincipal,
  upsertRegistroPago,
} from '../common/helpers/sacramento-persistence.helper';

const MATRIMONIO_INCLUDE = {
  esposo: {
    include: {
      padre: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
      madre: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
      bautizo: {
        select: { id: true, libro: true, folio: true, numeroActa: true, fechaBautizo: true },
      },
    },
  },
  esposa: {
    include: {
      padre: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
      madre: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
      bautizo: {
        select: { id: true, libro: true, folio: true, numeroActa: true, fechaBautizo: true },
      },
    },
  },
  ministro: true,
  parroco: true,
  participantes: {
    include: {
      persona: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
    },
    orderBy: { orden: 'asc' as const },
  },
  pago: {
    include: { tipoArancel: true },
  },
} satisfies Prisma.MatrimonioInclude;

@Injectable()
export class MatrimoniosService {
  constructor(private readonly prisma: PrismaService) { }

  // =========================================================================
  // ACTAS DE MATRIMONIO
  // =========================================================================

  findAll(q?: string, libro?: string) {
    const query = q?.trim();
    const where: Prisma.MatrimonioWhereInput = {};

    if (libro?.trim()) {
      where.libro = { contains: libro.trim(), mode: 'insensitive' };
    }

    if (query) {
      const tokens = query.split(/\s+/).filter(Boolean);
      where.AND = tokens.map((token) => {
        const cleanDigits = token.replace(/[\s-]/g, '');
        return {
          OR: [
            { libro: { contains: token, mode: 'insensitive' } },
            { folio: { contains: token, mode: 'insensitive' } },
            { numeroActa: { contains: token, mode: 'insensitive' } },
            { esposo: { cedula: { contains: cleanDigits, mode: 'insensitive' } } },
            { esposo: { apellidos: { contains: token, mode: 'insensitive' } } },
            { esposo: { nombres: { contains: token, mode: 'insensitive' } } },
            { esposa: { cedula: { contains: cleanDigits, mode: 'insensitive' } } },
            { esposa: { apellidos: { contains: token, mode: 'insensitive' } } },
            { esposa: { nombres: { contains: token, mode: 'insensitive' } } },
          ],
        };
      });
    }

    return this.prisma.matrimonio.findMany({
      where,
      include: MATRIMONIO_INCLUDE,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async findOne(id: number) {
    const mat = await this.prisma.matrimonio.findUnique({
      where: { id },
      include: MATRIMONIO_INCLUDE,
    });
    if (!mat) {
      throw new NotFoundException(`No se encontró el acta de matrimonio #${id}.`);
    }
    return mat;
  }

  async create(dto: CreateMatrimonioDto) {
    return this.prisma.$transaction(async (tx) => {
      const esposoId = await resolverPersonaPrincipal(tx, {
        personaId: dto.esposoId,
        persona: dto.esposo,
      });

      const esposaId = await resolverPersonaPrincipal(tx, {
        personaId: dto.esposaId,
        persona: dto.esposa,
      });

      if (esposoId === esposaId) {
        throw new BadRequestException(
          'El esposo y la esposa no pueden ser la misma persona.',
        );
      }

      const participantesResueltos = await resolverParticipantes(tx, dto.participantes);
      const pagoId = await upsertRegistroPago(tx, dto.pago);

      return tx.matrimonio.create({
        data: {
          esposoId,
          esposaId,
          libro: dto.libro.trim(),
          folio: dto.folio.trim(),
          numeroActa: dto.numeroActa.trim(),
          rcAnio: cleanText(dto.rcAnio),
          rcTomo: cleanText(dto.rcTomo),
          rcFolio: cleanText(dto.rcFolio),
          rcActa: cleanText(dto.rcActa),
          rcParroquia: cleanText(dto.rcParroquia)?.toUpperCase() ?? null,
          fechaMatrimonio: new Date(dto.fechaMatrimonio),
          ministroId: dto.ministroId ?? null,
          ministroExterno: dto.ministroId
            ? null
            : cleanText(dto.ministroExterno)?.toUpperCase() ?? null,
          parrocoId: dto.parrocoId ?? null,
          notaMarginal: cleanText(dto.notaMarginal),
          pagoId: pagoId ?? null,
          participantes: {
            create: participantesResueltos,
          },
        },
        include: MATRIMONIO_INCLUDE,
      });
    });
  }

  async update(id: number, dto: UpdateMatrimonioDto) {
    const actual = await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      const esposoId = await resolverPersonaPrincipal(tx, {
        personaId: dto.esposoId ?? actual.esposoId,
        persona: dto.esposo,
      });

      const esposaId = await resolverPersonaPrincipal(tx, {
        personaId: dto.esposaId ?? actual.esposaId,
        persona: dto.esposa,
      });

      if (esposoId === esposaId) {
        throw new BadRequestException(
          'El esposo y la esposa no pueden ser la misma persona.',
        );
      }

      const participantesResueltos =
        dto.participantes !== undefined
          ? await resolverParticipantes(tx, dto.participantes)
          : undefined;
      const pagoId = await upsertRegistroPago(tx, dto.pago, actual.pagoId);

      if (participantesResueltos !== undefined) {
        await tx.participanteSacramento.deleteMany({ where: { matrimonioId: id } });
      }

      return tx.matrimonio.update({
        where: { id },
        data: {
          esposoId,
          esposaId,
          libro: dto.libro.trim(),
          folio: dto.folio.trim(),
          numeroActa: dto.numeroActa.trim(),
          rcAnio: cleanText(dto.rcAnio),
          rcTomo: cleanText(dto.rcTomo),
          rcFolio: cleanText(dto.rcFolio),
          rcActa: cleanText(dto.rcActa),
          rcParroquia: cleanText(dto.rcParroquia)?.toUpperCase() ?? null,
          fechaMatrimonio: new Date(dto.fechaMatrimonio),
          ministroId: dto.ministroId ?? null,
          ministroExterno: dto.ministroId
            ? null
            : cleanText(dto.ministroExterno)?.toUpperCase() ?? null,
          parrocoId: dto.parrocoId ?? null,
          notaMarginal: cleanText(dto.notaMarginal),
          ...(pagoId !== undefined ? { pagoId } : {}),
          ...(participantesResueltos !== undefined
            ? { participantes: { create: participantesResueltos } }
            : {}),
        },
        include: MATRIMONIO_INCLUDE,
      });
    });
  }

  async remove(id: number) {
    const actual = await this.findOne(id);
    return this.prisma.$transaction(async (tx) => {
      await tx.matrimonio.delete({ where: { id } });
      if (actual.pagoId) {
        await tx.registroPago.delete({ where: { id: actual.pagoId } }).catch(() => undefined);
      }
      return { eliminada: true, id };
    });
  }

  // =========================================================================
  // NOTIFICACIONES DE MATRIMONIO (NOTMAT.DBF)
  // =========================================================================

  findAllNotificaciones(q?: string) {
    const query = q?.trim();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const where: Prisma.NotificacionMatrimonioWhereInput =
      tokens.length > 0
        ? {
          AND: tokens.map((token) => ({
            OR: [
              { contrayente: { contains: token, mode: 'insensitive' } },
              { conyuge: { contains: token, mode: 'insensitive' } },
              { iglesiaBautizo: { contains: token, mode: 'insensitive' } },
              { lugarBautizo: { contains: token, mode: 'insensitive' } },
              { tomo: { contains: token, mode: 'insensitive' } },
              { acta: { contains: token, mode: 'insensitive' } },
            ],
          })),
        }
        : {};

    return this.prisma.notificacionMatrimonio.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  createNotificacion(dto: CreateNotificacionMatrimonioDto) {
    return this.prisma.notificacionMatrimonio.create({
      data: {
        matrimonioId: dto.matrimonioId ?? null,
        contrayente: dto.contrayente.trim().toUpperCase(),
        conyuge: dto.conyuge.trim().toUpperCase(),
        padresTexto: cleanText(dto.padresTexto)?.toUpperCase() ?? null,
        iglesiaBautizo: cleanText(dto.iglesiaBautizo)?.toUpperCase() ?? null,
        lugarBautizo: cleanText(dto.lugarBautizo)?.toUpperCase() ?? null,
        fechaBautizo: parseOptionalDate(dto.fechaBautizo),
        tomo: cleanText(dto.tomo),
        pagina: cleanText(dto.pagina),
        acta: cleanText(dto.acta),
        fechaMatrimonio: parseOptionalDate(dto.fechaMatrimonio),
        observaciones: cleanText(dto.observaciones),
      },
    });
  }

  async updateNotificacion(id: number, dto: UpdateNotificacionMatrimonioDto) {
    const existe = await this.prisma.notificacionMatrimonio.findUnique({ where: { id } });
    if (!existe) throw new NotFoundException(`Notificación #${id} no encontrada.`);

    return this.prisma.notificacionMatrimonio.update({
      where: { id },
      data: {
        matrimonioId: dto.matrimonioId ?? null,
        contrayente: dto.contrayente.trim().toUpperCase(),
        conyuge: dto.conyuge.trim().toUpperCase(),
        padresTexto: cleanText(dto.padresTexto)?.toUpperCase() ?? null,
        iglesiaBautizo: cleanText(dto.iglesiaBautizo)?.toUpperCase() ?? null,
        lugarBautizo: cleanText(dto.lugarBautizo)?.toUpperCase() ?? null,
        fechaBautizo: parseOptionalDate(dto.fechaBautizo),
        tomo: cleanText(dto.tomo),
        pagina: cleanText(dto.pagina),
        acta: cleanText(dto.acta),
        fechaMatrimonio: parseOptionalDate(dto.fechaMatrimonio),
        observaciones: cleanText(dto.observaciones),
      },
    });
  }

  async removeNotificacion(id: number) {
    const existe = await this.prisma.notificacionMatrimonio.findUnique({ where: { id } });
    if (!existe) throw new NotFoundException(`Notificación #${id} no encontrada.`);
    return this.prisma.notificacionMatrimonio.delete({ where: { id } });
  }

  // =========================================================================
  // AVISOS DE MATRIMONIO (AVIMAT.DBF)
  // =========================================================================

  findAllAvisos(q?: string) {
    const query = q?.trim();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const where: Prisma.AvisoMatrimonioWhereInput =
      tokens.length > 0
        ? {
          AND: tokens.map((token) => ({
            OR: [
              { contrayente: { contains: token, mode: 'insensitive' } },
              { conyuge: { contains: token, mode: 'insensitive' } },
              { parroquiaDestino: { contains: token, mode: 'insensitive' } },
              { iglesiaBautizo: { contains: token, mode: 'insensitive' } },
              { lugarMatrimonio: { contains: token, mode: 'insensitive' } },
              { tomo: { contains: token, mode: 'insensitive' } },
              { numero: { contains: token, mode: 'insensitive' } },
            ],
          })),
        }
        : {};

    return this.prisma.avisoMatrimonio.findMany({
      where,
      include: { parroco: true },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  createAviso(dto: CreateAvisoMatrimonioDto) {
    return this.prisma.avisoMatrimonio.create({
      data: {
        matrimonioId: dto.matrimonioId ?? null,
        parroquiaDestino: cleanText(dto.parroquiaDestino)?.toUpperCase() ?? null,
        fechaEmision: parseOptionalDate(dto.fechaEmision),
        parrocoId: dto.parrocoId ?? null,
        contrayente: dto.contrayente.trim().toUpperCase(),
        conyuge: dto.conyuge.trim().toUpperCase(),
        padresTexto: cleanText(dto.padresTexto)?.toUpperCase() ?? null,
        iglesiaBautizo: cleanText(dto.iglesiaBautizo)?.toUpperCase() ?? null,
        lugarBautizo: cleanText(dto.lugarBautizo)?.toUpperCase() ?? null,
        fechaBautizo: parseOptionalDate(dto.fechaBautizo),
        tomo: cleanText(dto.tomo),
        folio: cleanText(dto.folio),
        numero: cleanText(dto.numero),
        lugarMatrimonio: cleanText(dto.lugarMatrimonio)?.toUpperCase() ?? null,
        fechaMatrimonio: parseOptionalDate(dto.fechaMatrimonio),
        talonParrocoDestino: cleanText(dto.talonParrocoDestino)?.toUpperCase() ?? null,
        talonParroquia: cleanText(dto.talonParroquia)?.toUpperCase() ?? null,
        talonPagina: cleanText(dto.talonPagina),
        talonNumero: cleanText(dto.talonNumero),
        talonTomo: cleanText(dto.talonTomo),
        talonNombre: cleanText(dto.talonNombre)?.toUpperCase() ?? null,
        observaciones: cleanText(dto.observaciones),
      },
      include: { parroco: true },
    });
  }

  async updateAviso(id: number, dto: UpdateAvisoMatrimonioDto) {
    const existe = await this.prisma.avisoMatrimonio.findUnique({ where: { id } });
    if (!existe) throw new NotFoundException(`Aviso #${id} no encontrado.`);

    return this.prisma.avisoMatrimonio.update({
      where: { id },
      data: {
        matrimonioId: dto.matrimonioId ?? null,
        parroquiaDestino: cleanText(dto.parroquiaDestino)?.toUpperCase() ?? null,
        fechaEmision: parseOptionalDate(dto.fechaEmision),
        parrocoId: dto.parrocoId ?? null,
        contrayente: dto.contrayente.trim().toUpperCase(),
        conyuge: dto.conyuge.trim().toUpperCase(),
        padresTexto: cleanText(dto.padresTexto)?.toUpperCase() ?? null,
        iglesiaBautizo: cleanText(dto.iglesiaBautizo)?.toUpperCase() ?? null,
        lugarBautizo: cleanText(dto.lugarBautizo)?.toUpperCase() ?? null,
        fechaBautizo: parseOptionalDate(dto.fechaBautizo),
        tomo: cleanText(dto.tomo),
        folio: cleanText(dto.folio),
        numero: cleanText(dto.numero),
        lugarMatrimonio: cleanText(dto.lugarMatrimonio)?.toUpperCase() ?? null,
        fechaMatrimonio: parseOptionalDate(dto.fechaMatrimonio),
        talonParrocoDestino: cleanText(dto.talonParrocoDestino)?.toUpperCase() ?? null,
        talonParroquia: cleanText(dto.talonParroquia)?.toUpperCase() ?? null,
        talonPagina: cleanText(dto.talonPagina),
        talonNumero: cleanText(dto.talonNumero),
        talonTomo: cleanText(dto.talonTomo),
        talonNombre: cleanText(dto.talonNombre)?.toUpperCase() ?? null,
        observaciones: cleanText(dto.observaciones),
      },
      include: { parroco: true },
    });
  }

  async removeAviso(id: number) {
    const existe = await this.prisma.avisoMatrimonio.findUnique({ where: { id } });
    if (!existe) throw new NotFoundException(`Aviso #${id} no encontrado.`);
    return this.prisma.avisoMatrimonio.delete({ where: { id } });
  }
}
