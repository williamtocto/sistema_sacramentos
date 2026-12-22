import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateComunionDto, UpdateComunionDto } from './dto/comunion.dto';
import {
  cleanText,
  resolverParticipantes,
  resolverPersonaPrincipal,
  upsertRegistroPago,
} from '../common/helpers/sacramento-persistence.helper';

const COMUNION_INCLUDE = {
  persona: {
    include: {
      padre: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
      madre: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
      bautizo: {
        select: {
          id: true,
          libro: true,
          folio: true,
          numeroActa: true,
          iglesia: true,
          lugarBautizo: true,
          fechaBautizo: true,
        },
      },
    },
  },
  ministro: true,
  parroco: true,
  padrinos: {
    include: {
      persona: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
    },
    orderBy: { orden: 'asc' as const },
  },
  pago: {
    include: { tipoArancel: true },
  },
} satisfies Prisma.ComunionInclude;

@Injectable()
export class ComunionesService {
  constructor(private readonly prisma: PrismaService) { }

  findAll(q?: string, libro?: string) {
    const query = q?.trim();
    const where: Prisma.ComunionWhereInput = {};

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
            { pagina: { contains: token, mode: 'insensitive' } },
            { numeroActa: { contains: token, mode: 'insensitive' } },
            { persona: { cedula: { contains: cleanDigits, mode: 'insensitive' } } },
            { persona: { apellidos: { contains: token, mode: 'insensitive' } } },
            { persona: { nombres: { contains: token, mode: 'insensitive' } } },
          ],
        };
      });
    }

    return this.prisma.comunion.findMany({
      where,
      include: COMUNION_INCLUDE,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async findOne(id: number) {
    const comunion = await this.prisma.comunion.findUnique({
      where: { id },
      include: COMUNION_INCLUDE,
    });
    if (!comunion) {
      throw new NotFoundException(`No se encontró el registro de Comunión #${id}.`);
    }
    return comunion;
  }

  async create(dto: CreateComunionDto) {
    return this.prisma.$transaction(async (tx) => {
      const personaId = await resolverPersonaPrincipal(tx, {
        personaId: dto.personaId,
        persona: dto.persona,
        padreId: dto.padreId,
        padre: dto.padre,
        madreId: dto.madreId,
        madre: dto.madre,
      });

      const yaTieneComunion = await tx.comunion.findUnique({
        where: { personaId },
        select: { id: true, libro: true, pagina: true, numeroActa: true },
      });
      if (yaTieneComunion) {
        throw new ConflictException(
          `Esta persona ya cuenta con un registro de Primera Comunión (Libro ${yaTieneComunion.libro}, Página ${yaTieneComunion.pagina}, Acta ${yaTieneComunion.numeroActa}).`,
        );
      }

      const padrinosResueltos = await resolverParticipantes(tx, dto.padrinos);
      const pagoId = await upsertRegistroPago(tx, dto.pago);

      return tx.comunion.create({
        data: {
          personaId,
          libro: dto.libro.trim(),
          pagina: dto.pagina.trim(),
          numeroActa: dto.numeroActa.trim(),
          iglesia: (cleanText(dto.iglesia) ?? 'San Pedro de Sayausí').toUpperCase(),
          lugarComunion: (cleanText(dto.lugarComunion) ?? 'Sayausí').toUpperCase(),
          fechaComunion: new Date(dto.fechaComunion),
          catequesis: cleanText(dto.catequesis)?.toUpperCase() ?? null,
          ministroId: dto.ministroId ?? null,
          ministroExterno: dto.ministroId
            ? null
            : cleanText(dto.ministroExterno)?.toUpperCase() ?? null,
          parrocoId: dto.parrocoId ?? null,
          notaMarginal: cleanText(dto.notaMarginal),
          pagoId: pagoId ?? null,
          padrinos: {
            create: padrinosResueltos,
          },
        },
        include: COMUNION_INCLUDE,
      });
    });
  }

  async update(id: number, dto: UpdateComunionDto) {
    const actual = await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      const personaId = await resolverPersonaPrincipal(tx, {
        personaId: dto.personaId ?? actual.personaId,
        persona: dto.persona,
        padreId: dto.padreId,
        padre: dto.padre,
        madreId: dto.madreId,
        madre: dto.madre,
      });

      if (personaId !== actual.personaId) {
        const dup = await tx.comunion.findUnique({ where: { personaId } });
        if (dup) {
          throw new ConflictException(
            'La persona seleccionada ya tiene otro registro de Primera Comunión.',
          );
        }
      }

      const padrinosResueltos =
        dto.padrinos !== undefined ? await resolverParticipantes(tx, dto.padrinos) : undefined;
      const pagoId = await upsertRegistroPago(tx, dto.pago, actual.pagoId);

      if (padrinosResueltos !== undefined) {
        await tx.participanteSacramento.deleteMany({ where: { comunionId: id } });
      }

      return tx.comunion.update({
        where: { id },
        data: {
          personaId,
          libro: dto.libro.trim(),
          pagina: dto.pagina.trim(),
          numeroActa: dto.numeroActa.trim(),
          iglesia: (cleanText(dto.iglesia) ?? 'San Pedro de Sayausí').toUpperCase(),
          lugarComunion: (cleanText(dto.lugarComunion) ?? 'Sayausí').toUpperCase(),
          fechaComunion: new Date(dto.fechaComunion),
          catequesis: cleanText(dto.catequesis)?.toUpperCase() ?? null,
          ministroId: dto.ministroId ?? null,
          ministroExterno: dto.ministroId
            ? null
            : cleanText(dto.ministroExterno)?.toUpperCase() ?? null,
          parrocoId: dto.parrocoId ?? null,
          notaMarginal: cleanText(dto.notaMarginal),
          ...(pagoId !== undefined ? { pagoId } : {}),
          ...(padrinosResueltos !== undefined
            ? { padrinos: { create: padrinosResueltos } }
            : {}),
        },
        include: COMUNION_INCLUDE,
      });
    });
  }

  async remove(id: number) {
    const actual = await this.findOne(id);
    return this.prisma.$transaction(async (tx) => {
      await tx.comunion.delete({ where: { id } });
      if (actual.pagoId) {
        await tx.registroPago.delete({ where: { id: actual.pagoId } }).catch(() => undefined);
      }
      return { eliminada: true, id };
    });
  }
}
