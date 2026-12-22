import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePersonaDto, UpdatePersonaDto } from './dto/persona.dto';
import {
  normalizarCedula,
  validarCedulaEcuatoriana,
} from '../common/validators/cedula-ecuador.validator';
import {
  cleanText,
  parseOptionalDate,
} from '../common/helpers/sacramento-persistence.helper';

const PERSONA_INCLUDE = {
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
  confirmacion: {
    select: {
      id: true,
      libro: true,
      pagina: true,
      numeroActa: true,
      fechaConfirmacion: true,
    },
  },
  defuncion: {
    select: {
      id: true,
      libro: true,
      folio: true,
      numeroActa: true,
      fechaCelebracion: true,
      fechaFallecimiento: true,
    },
  },
  matrimoniosComoEsposo: {
    select: {
      id: true,
      libro: true,
      folio: true,
      numeroActa: true,
      fechaMatrimonio: true,
    },
  },
  matrimoniosComoEsposa: {
    select: {
      id: true,
      libro: true,
      folio: true,
      numeroActa: true,
      fechaMatrimonio: true,
    },
  },
} satisfies Prisma.PersonaInclude;

@Injectable()
export class PersonasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(q?: string, limit = 50) {
    const query = q?.trim();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const where: Prisma.PersonaWhereInput =
      tokens.length > 0
        ? {
            AND: tokens.map((token) => ({
              OR: [
                { cedula: { contains: token.replace(/[\s-]/g, ''), mode: 'insensitive' } },
                { apellidos: { contains: token, mode: 'insensitive' } },
                { nombres: { contains: token, mode: 'insensitive' } },
              ],
            })),
          }
        : {};

    return this.prisma.persona.findMany({
      where,
      include: PERSONA_INCLUDE,
      orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }],
      take: Math.min(Math.max(Number(limit) || 50, 1), 200),
    });
  }

  async findOne(id: number) {
    const persona = await this.prisma.persona.findUnique({
      where: { id },
      include: PERSONA_INCLUDE,
    });
    if (!persona) {
      throw new NotFoundException(`No se encontró la persona con ID #${id}.`);
    }
    return persona;
  }

  async verificarCedula(cedulaRaw: string, excludeId?: number) {
    const cedula = normalizarCedula(cedulaRaw);
    if (!cedula) {
      return { valida: true, disponible: true, cedulaNormalizada: null };
    }

    const errorFormato = validarCedulaEcuatoriana(cedula);
    if (errorFormato) {
      return {
        valida: false,
        disponible: false,
        cedulaNormalizada: cedula,
        mensaje: errorFormato,
      };
    }

    const existente = await this.prisma.persona.findUnique({
      where: { cedula },
      select: { id: true, apellidos: true, nombres: true, cedula: true },
    });

    if (existente && existente.id !== excludeId) {
      return {
        valida: true,
        disponible: false,
        cedulaNormalizada: cedula,
        mensaje: `La cédula ${cedula} ya está registrada para ${existente.apellidos} ${existente.nombres}.`,
        personaExistente: existente,
      };
    }

    return {
      valida: true,
      disponible: true,
      cedulaNormalizada: cedula,
      mensaje: 'Cédula válida y disponible.',
    };
  }

  async create(dto: CreatePersonaDto) {
    const cedula = normalizarCedula(dto.cedula);
    if (cedula) {
      const errorFormato = validarCedulaEcuatoriana(cedula);
      if (errorFormato) throw new BadRequestException(errorFormato);

      const dup = await this.prisma.persona.findUnique({
        where: { cedula },
        select: { id: true, apellidos: true, nombres: true },
      });
      if (dup) {
        throw new ConflictException(
          `La cédula ${cedula} ya está registrada para ${dup.apellidos} ${dup.nombres}.`,
        );
      }
    }

    return this.prisma.persona.create({
      data: {
        cedula,
        apellidos: dto.apellidos.trim().toUpperCase(),
        nombres: dto.nombres.trim().toUpperCase(),
        fechaNacimiento: parseOptionalDate(dto.fechaNacimiento),
        lugarNacimiento: cleanText(dto.lugarNacimiento)?.toUpperCase() ?? null,
        sexo: dto.sexo ?? null,
        telefono: cleanText(dto.telefono),
        direccion: cleanText(dto.direccion),
        padreId: dto.padreId ?? null,
        madreId: dto.madreId ?? null,
      },
      include: PERSONA_INCLUDE,
    });
  }

  async update(id: number, dto: UpdatePersonaDto) {
    await this.findOne(id);

    const data: Prisma.PersonaUncheckedUpdateInput = {};

    if (dto.cedula !== undefined) {
      const cedula = normalizarCedula(dto.cedula);
      if (cedula) {
        const errorFormato = validarCedulaEcuatoriana(cedula);
        if (errorFormato) throw new BadRequestException(errorFormato);

        const dup = await this.prisma.persona.findUnique({
          where: { cedula },
          select: { id: true, apellidos: true, nombres: true },
        });
        if (dup && dup.id !== id) {
          throw new ConflictException(
            `La cédula ${cedula} ya está registrada para ${dup.apellidos} ${dup.nombres}.`,
          );
        }
      }
      data.cedula = cedula;
    }

    if (dto.apellidos !== undefined) data.apellidos = dto.apellidos.trim().toUpperCase();
    if (dto.nombres !== undefined) data.nombres = dto.nombres.trim().toUpperCase();
    if (dto.fechaNacimiento !== undefined) {
      data.fechaNacimiento = parseOptionalDate(dto.fechaNacimiento);
    }
    if (dto.lugarNacimiento !== undefined) {
      data.lugarNacimiento = cleanText(dto.lugarNacimiento)?.toUpperCase() ?? null;
    }
    if (dto.sexo !== undefined) data.sexo = dto.sexo;
    if (dto.telefono !== undefined) data.telefono = cleanText(dto.telefono);
    if (dto.direccion !== undefined) data.direccion = cleanText(dto.direccion);
    if (dto.padreId !== undefined) {
      if (dto.padreId === id) throw new BadRequestException('Una persona no puede ser su propio padre.');
      data.padreId = dto.padreId;
    }
    if (dto.madreId !== undefined) {
      if (dto.madreId === id) throw new BadRequestException('Una persona no puede ser su propia madre.');
      data.madreId = dto.madreId;
    }

    return this.prisma.persona.update({
      where: { id },
      data,
      include: PERSONA_INCLUDE,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.persona.delete({ where: { id } });
  }
}
