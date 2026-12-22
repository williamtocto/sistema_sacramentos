import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateConfirmacionDto,
  UpdateConfirmacionDto,
} from './dto/confirmacion.dto';
import {
  cleanText,
  parseOptionalDate,
  resolverParticipantes,
  resolverPersonaPrincipal,
  upsertRegistroPago,
} from '../common/helpers/sacramento-persistence.helper';

const CONFIRMACION_INCLUDE = {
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
      comunion: {
        select: {
          id: true,
          libro: true,
          pagina: true,
          numeroActa: true,
          fechaComunion: true,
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
} satisfies Prisma.ConfirmacionInclude;

@Injectable()
export class ConfirmacionesService {
  constructor(private readonly prisma: PrismaService) { }

  findAll(q?: string, libro?: string) {
    const query = q?.trim();
    const where: Prisma.ConfirmacionWhereInput = {};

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

    return this.prisma.confirmacion.findMany({
      where,
      include: CONFIRMACION_INCLUDE,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async findOne(id: number) {
    const confirmacion = await this.prisma.confirmacion.findUnique({
      where: { id },
      include: CONFIRMACION_INCLUDE,
    });
    if (!confirmacion) {
      throw new NotFoundException(`No se encontró el registro de Confirmación #${id}.`);
    }
    return confirmacion;
  }

  async create(dto: CreateConfirmacionDto) {
    return this.prisma.$transaction(async (tx) => {
      const personaId = await resolverPersonaPrincipal(tx, {
        personaId: dto.personaId,
        persona: dto.persona,
        padreId: dto.padreId,
        padre: dto.padre,
        madreId: dto.madreId,
        madre: dto.madre,
      });

      const yaTieneConfirmacion = await tx.confirmacion.findUnique({
        where: { personaId },
        select: { id: true, libro: true, pagina: true, numeroActa: true },
      });
      if (yaTieneConfirmacion) {
        throw new ConflictException(
          `Esta persona ya cuenta con un registro de Confirmación (Libro ${yaTieneConfirmacion.libro}, Página ${yaTieneConfirmacion.pagina}, Acta ${yaTieneConfirmacion.numeroActa}).`,
        );
      }

      // Si no enviaron referencia manual de bautizo, intentar completar desde su Bautizo en BD
      const bautizoExistente = await tx.bautizo.findUnique({
        where: { personaId },
        select: { iglesia: true, lugarBautizo: true, fechaBautizo: true },
      });

      const padrinosResueltos = await resolverParticipantes(tx, dto.padrinos);
      const pagoId = await upsertRegistroPago(tx, dto.pago);

      return tx.confirmacion.create({
        data: {
          personaId,
          libro: dto.libro.trim(),
          pagina: dto.pagina.trim(),
          numeroActa: dto.numeroActa.trim(),
          iglesia: (cleanText(dto.iglesia) ?? 'San Pedro de Sayausí').toUpperCase(),
          lugarConfirmacion: (cleanText(dto.lugarConfirmacion) ?? 'Sayausí').toUpperCase(),
          fechaConfirmacion: new Date(dto.fechaConfirmacion),
          ministroId: dto.ministroId ?? null,
          obispoMinistro: dto.ministroId
            ? null
            : cleanText(dto.obispoMinistro)?.toUpperCase() ?? null,
          parrocoId: dto.parrocoId ?? null,
          iglesiaBautizo:
            cleanText(dto.iglesiaBautizo)?.toUpperCase() ??
            bautizoExistente?.iglesia ??
            null,
          lugarBautizo:
            cleanText(dto.lugarBautizo)?.toUpperCase() ??
            bautizoExistente?.lugarBautizo ??
            null,
          fechaBautizoRef:
            parseOptionalDate(dto.fechaBautizoRef) ??
            bautizoExistente?.fechaBautizo ??
            null,
          notaMarginal: cleanText(dto.notaMarginal),
          pagoId: pagoId ?? null,
          padrinos: {
            create: padrinosResueltos,
          },
        },
        include: CONFIRMACION_INCLUDE,
      });
    });
  }

  async update(id: number, dto: UpdateConfirmacionDto) {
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
        const dup = await tx.confirmacion.findUnique({ where: { personaId } });
        if (dup) {
          throw new ConflictException(
            'La persona seleccionada ya tiene otro registro de Confirmación.',
          );
        }
      }

      const padrinosResueltos =
        dto.padrinos !== undefined ? await resolverParticipantes(tx, dto.padrinos) : undefined;
      const pagoId = await upsertRegistroPago(tx, dto.pago, actual.pagoId);

      if (padrinosResueltos !== undefined) {
        await tx.participanteSacramento.deleteMany({ where: { confirmacionId: id } });
      }

      return tx.confirmacion.update({
        where: { id },
        data: {
          personaId,
          libro: dto.libro.trim(),
          pagina: dto.pagina.trim(),
          numeroActa: dto.numeroActa.trim(),
          iglesia: (cleanText(dto.iglesia) ?? 'San Pedro de Sayausí').toUpperCase(),
          lugarConfirmacion: (cleanText(dto.lugarConfirmacion) ?? 'Sayausí').toUpperCase(),
          fechaConfirmacion: new Date(dto.fechaConfirmacion),
          ministroId: dto.ministroId ?? null,
          obispoMinistro: dto.ministroId
            ? null
            : cleanText(dto.obispoMinistro)?.toUpperCase() ?? null,
          parrocoId: dto.parrocoId ?? null,
          iglesiaBautizo: cleanText(dto.iglesiaBautizo)?.toUpperCase() ?? null,
          lugarBautizo: cleanText(dto.lugarBautizo)?.toUpperCase() ?? null,
          fechaBautizoRef: parseOptionalDate(dto.fechaBautizoRef),
          notaMarginal: cleanText(dto.notaMarginal),
          ...(pagoId !== undefined ? { pagoId } : {}),
          ...(padrinosResueltos !== undefined
            ? { padrinos: { create: padrinosResueltos } }
            : {}),
        },
        include: CONFIRMACION_INCLUDE,
      });
    });
  }

  async remove(id: number) {
    const actual = await this.findOne(id);
    return this.prisma.$transaction(async (tx) => {
      await tx.confirmacion.delete({ where: { id } });
      if (actual.pagoId) {
        await tx.registroPago.delete({ where: { id: actual.pagoId } }).catch(() => undefined);
      }
      return { eliminada: true, id };
    });
  }
}
