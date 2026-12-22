import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDefuncionDto, UpdateDefuncionDto } from './dto/defuncion.dto';
import {
  cleanText,
  parseOptionalDate,
  resolverPersonaPrincipal,
  upsertRegistroPago,
} from '../common/helpers/sacramento-persistence.helper';

const DEFUNCION_INCLUDE = {
  persona: {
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
  pago: {
    include: { tipoArancel: true },
  },
} satisfies Prisma.DefuncionInclude;

@Injectable()
export class DefuncionesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(q?: string, libro?: string) {
    const query = q?.trim();
    const where: Prisma.DefuncionWhereInput = {};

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
            { lugarFallecimiento: { contains: token, mode: 'insensitive' } },
            { causaMuerte: { contains: token, mode: 'insensitive' } },
            { persona: { cedula: { contains: cleanDigits, mode: 'insensitive' } } },
            { persona: { apellidos: { contains: token, mode: 'insensitive' } } },
            { persona: { nombres: { contains: token, mode: 'insensitive' } } },
          ],
        };
      });
    }

    return this.prisma.defuncion.findMany({
      where,
      include: DEFUNCION_INCLUDE,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async findOne(id: number) {
    const defuncion = await this.prisma.defuncion.findUnique({
      where: { id },
      include: DEFUNCION_INCLUDE,
    });
    if (!defuncion) {
      throw new NotFoundException(`No se encontró el acta de defunción #${id}.`);
    }
    return defuncion;
  }

  async create(dto: CreateDefuncionDto) {
    return this.prisma.$transaction(async (tx) => {
      const personaId = await resolverPersonaPrincipal(tx, {
        personaId: dto.personaId,
        persona: dto.persona,
        padreId: dto.padreId,
        padre: dto.padre,
        madreId: dto.madreId,
        madre: dto.madre,
      });

      const yaTieneDefuncion = await tx.defuncion.findUnique({
        where: { personaId },
        select: { id: true, libro: true, folio: true, numeroActa: true },
      });
      if (yaTieneDefuncion) {
        throw new ConflictException(
          `Esta persona ya cuenta con un acta de Defunción (Libro ${yaTieneDefuncion.libro}, Folio ${yaTieneDefuncion.folio}, Acta ${yaTieneDefuncion.numeroActa}).`,
        );
      }

      const pagoId = await upsertRegistroPago(tx, dto.pago);

      return tx.defuncion.create({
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
          lugarCelebracion: (cleanText(dto.lugarCelebracion) ?? 'Sayausí').toUpperCase(),
          fechaCelebracion: new Date(dto.fechaCelebracion),
          lugarFallecimiento: cleanText(dto.lugarFallecimiento)?.toUpperCase() ?? null,
          fechaFallecimiento: parseOptionalDate(dto.fechaFallecimiento),
          edad: dto.edad ?? null,
          causaMuerte: cleanText(dto.causaMuerte)?.toUpperCase() ?? null,
          cementerio: cleanText(dto.cementerio)?.toUpperCase() ?? null,
          ministroId: dto.ministroId ?? null,
          ministroExterno: dto.ministroId
            ? null
            : cleanText(dto.ministroExterno)?.toUpperCase() ?? null,
          parrocoId: dto.parrocoId ?? null,
          notaMarginal: cleanText(dto.notaMarginal),
          pagoId: pagoId ?? null,
        },
        include: DEFUNCION_INCLUDE,
      });
    });
  }

  async update(id: number, dto: UpdateDefuncionDto) {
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
        const dup = await tx.defuncion.findUnique({ where: { personaId } });
        if (dup) {
          throw new ConflictException(
            'La persona seleccionada ya tiene otro registro de Defunción.',
          );
        }
      }

      const pagoId = await upsertRegistroPago(tx, dto.pago, actual.pagoId);

      return tx.defuncion.update({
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
          lugarCelebracion: (cleanText(dto.lugarCelebracion) ?? 'Sayausí').toUpperCase(),
          fechaCelebracion: new Date(dto.fechaCelebracion),
          lugarFallecimiento: cleanText(dto.lugarFallecimiento)?.toUpperCase() ?? null,
          fechaFallecimiento: parseOptionalDate(dto.fechaFallecimiento),
          edad: dto.edad ?? null,
          causaMuerte: cleanText(dto.causaMuerte)?.toUpperCase() ?? null,
          cementerio: cleanText(dto.cementerio)?.toUpperCase() ?? null,
          ministroId: dto.ministroId ?? null,
          ministroExterno: dto.ministroId
            ? null
            : cleanText(dto.ministroExterno)?.toUpperCase() ?? null,
          parrocoId: dto.parrocoId ?? null,
          notaMarginal: cleanText(dto.notaMarginal),
          ...(pagoId !== undefined ? { pagoId } : {}),
        },
        include: DEFUNCION_INCLUDE,
      });
    });
  }

  async remove(id: number) {
    const actual = await this.findOne(id);
    return this.prisma.$transaction(async (tx) => {
      await tx.defuncion.delete({ where: { id } });
      if (actual.pagoId) {
        await tx.registroPago.delete({ where: { id: actual.pagoId } }).catch(() => undefined);
      }
      return { eliminada: true, id };
    });
  }
}
