import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBautizoDto, UpdateBautizoDto } from './dto/bautizo.dto';
import {
  cleanText,
  resolverParticipantes,
  resolverPersonaPrincipal,
  upsertRegistroPago,
} from '../common/helpers/sacramento-persistence.helper';

const BAUTIZO_INCLUDE = {
  persona: {
    include: {
      padre: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
      madre: { select: { id: true, cedula: true, apellidos: true, nombres: true } },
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
} satisfies Prisma.BautizoInclude;

@Injectable()
export class BautizosService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(q?: string, libro?: string) {
    const query = q?.trim();
    const where: Prisma.BautizoWhereInput = {};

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
            { persona: { cedula: { contains: cleanDigits, mode: 'insensitive' } } },
            { persona: { apellidos: { contains: token, mode: 'insensitive' } } },
            { persona: { nombres: { contains: token, mode: 'insensitive' } } },
          ],
        };
      });
    }

    return this.prisma.bautizo.findMany({
      where,
      include: BAUTIZO_INCLUDE,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async findOne(id: number) {
    const bautizo = await this.prisma.bautizo.findUnique({
      where: { id },
      include: BAUTIZO_INCLUDE,
    });
    if (!bautizo) {
      throw new NotFoundException(`No se encontró el acta de bautizo #${id}.`);
    }
    return bautizo;
  }

  async create(dto: CreateBautizoDto) {
    return this.prisma.$transaction(async (tx) => {
      const personaId = await resolverPersonaPrincipal(tx, {
        personaId: dto.personaId,
        persona: dto.persona,
        padreId: dto.padreId,
        padre: dto.padre,
        madreId: dto.madreId,
        madre: dto.madre,
      });

      const yaTieneBautizo = await tx.bautizo.findUnique({
        where: { personaId },
        select: { id: true, libro: true, folio: true, numeroActa: true },
      });
      if (yaTieneBautizo) {
        throw new ConflictException(
          `Esta persona ya cuenta con un registro de Bautizo (Libro ${yaTieneBautizo.libro}, Folio ${yaTieneBautizo.folio}, Acta ${yaTieneBautizo.numeroActa}).`,
        );
      }

      const padrinosResueltos = await resolverParticipantes(tx, dto.padrinos);
      const pagoId = await upsertRegistroPago(tx, dto.pago);

      return tx.bautizo.create({
        data: {
          personaId,
          libro: dto.libro.trim(),
          folio: dto.folio.trim(),
          numeroActa: dto.numeroActa.trim(),
          rcAnio: cleanText(dto.rcAnio),
          rcTomo: cleanText(dto.rcTomo),
          rcFolio: cleanText(dto.rcFolio),
          rcActa: cleanText(dto.rcActa),
          rcParroquia: cleanText(dto.rcParroquia)?.toUpperCase() ?? null,
          iglesia: (cleanText(dto.iglesia) ?? 'San Pedro de Sayausí').toUpperCase(),
          lugarBautizo: (cleanText(dto.lugarBautizo) ?? 'Sayausí').toUpperCase(),
          fechaBautizo: new Date(dto.fechaBautizo),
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
        include: BAUTIZO_INCLUDE,
      });
    });
  }

  async update(id: number, dto: UpdateBautizoDto) {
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
        const dup = await tx.bautizo.findUnique({ where: { personaId } });
        if (dup) {
          throw new ConflictException(
            'La persona seleccionada ya tiene otro registro de Bautizo.',
          );
        }
      }

      const padrinosResueltos =
        dto.padrinos !== undefined ? await resolverParticipantes(tx, dto.padrinos) : undefined;
      const pagoId = await upsertRegistroPago(tx, dto.pago, actual.pagoId);

      if (padrinosResueltos !== undefined) {
        await tx.participanteSacramento.deleteMany({ where: { bautizoId: id } });
      }

      return tx.bautizo.update({
        where: { id },
        data: {
          personaId,
          libro: dto.libro.trim(),
          folio: dto.folio.trim(),
          numeroActa: dto.numeroActa.trim(),
          rcAnio: cleanText(dto.rcAnio),
          rcTomo: cleanText(dto.rcTomo),
          rcFolio: cleanText(dto.rcFolio),
          rcActa: cleanText(dto.rcActa),
          rcParroquia: cleanText(dto.rcParroquia)?.toUpperCase() ?? null,
          iglesia: (cleanText(dto.iglesia) ?? 'San Pedro de Sayausí').toUpperCase(),
          lugarBautizo: (cleanText(dto.lugarBautizo) ?? 'Sayausí').toUpperCase(),
          fechaBautizo: new Date(dto.fechaBautizo),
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
        include: BAUTIZO_INCLUDE,
      });
    });
  }

  async remove(id: number) {
    const actual = await this.findOne(id);
    return this.prisma.$transaction(async (tx) => {
      await tx.bautizo.delete({ where: { id } });
      if (actual.pagoId) {
        await tx.registroPago.delete({ where: { id: actual.pagoId } }).catch(() => undefined);
      }
      return { eliminada: true, id };
    });
  }
}
