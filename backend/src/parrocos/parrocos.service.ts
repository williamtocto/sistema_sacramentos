import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateParrocoDto, UpdateParrocoDto } from './dto/parroco.dto';
import {
  normalizarCedula,
  validarCedulaEcuatoriana,
} from '../common/validators/cedula-ecuador.validator';
import { cleanText } from '../common/helpers/sacramento-persistence.helper';

@Injectable()
export class ParrocosService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(soloActivos?: boolean, q?: string) {
    const query = q?.trim();
    const where: Prisma.ParrocoWhereInput = {};

    if (soloActivos) {
      where.activo = true;
    }
    if (query) {
      const tokens = query.split(/\s+/).filter(Boolean);
      where.AND = tokens.map((token) => ({
        OR: [
          { cedula: { contains: token.replace(/[\s-]/g, ''), mode: 'insensitive' } },
          { apellidos: { contains: token, mode: 'insensitive' } },
          { nombres: { contains: token, mode: 'insensitive' } },
          { comunidad: { contains: token, mode: 'insensitive' } },
        ],
      }));
    }

    return this.prisma.parroco.findMany({
      where,
      orderBy: [{ esParrocoActual: 'desc' }, { activo: 'desc' }, { apellidos: 'asc' }],
    });
  }

  async findOne(id: number) {
    const parroco = await this.prisma.parroco.findUnique({ where: { id } });
    if (!parroco) {
      throw new NotFoundException(`No se encontró el sacerdote con ID #${id}.`);
    }
    return parroco;
  }

  async create(dto: CreateParrocoDto) {
    const cedula = normalizarCedula(dto.cedula);
    if (cedula) {
      const err = validarCedulaEcuatoriana(cedula);
      if (err) throw new BadRequestException(err);

      const dup = await this.prisma.parroco.findUnique({ where: { cedula } });
      if (dup) {
        throw new ConflictException(
          `La cédula ${cedula} ya está registrada para ${dup.titulo} ${dup.nombres} ${dup.apellidos}.`,
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.esParrocoActual) {
        await tx.parroco.updateMany({
          where: { esParrocoActual: true },
          data: { esParrocoActual: false },
        });
      }

      return tx.parroco.create({
        data: {
          cedula,
          titulo: cleanText(dto.titulo) ?? 'Pbro.',
          apellidos: dto.apellidos.trim().toUpperCase(),
          nombres: dto.nombres.trim().toUpperCase(),
          comunidad: cleanText(dto.comunidad)?.toUpperCase() ?? null,
          telefono: cleanText(dto.telefono),
          observaciones: cleanText(dto.observaciones),
          esParrocoActual: dto.esParrocoActual ?? false,
          activo: dto.activo ?? true,
        },
      });
    });
  }

  async update(id: number, dto: UpdateParrocoDto) {
    await this.findOne(id);

    const data: Prisma.ParrocoUpdateInput = {};
    if (dto.cedula !== undefined) {
      const cedula = normalizarCedula(dto.cedula);
      if (cedula) {
        const err = validarCedulaEcuatoriana(cedula);
        if (err) throw new BadRequestException(err);

        const dup = await this.prisma.parroco.findUnique({ where: { cedula } });
        if (dup && dup.id !== id) {
          throw new ConflictException(
            `La cédula ${cedula} ya está registrada para ${dup.titulo} ${dup.nombres} ${dup.apellidos}.`,
          );
        }
      }
      data.cedula = cedula;
    }

    if (dto.titulo !== undefined) data.titulo = cleanText(dto.titulo) ?? 'Pbro.';
    if (dto.apellidos !== undefined) data.apellidos = dto.apellidos.trim().toUpperCase();
    if (dto.nombres !== undefined) data.nombres = dto.nombres.trim().toUpperCase();
    if (dto.comunidad !== undefined) {
      data.comunidad = cleanText(dto.comunidad)?.toUpperCase() ?? null;
    }
    if (dto.telefono !== undefined) data.telefono = cleanText(dto.telefono);
    if (dto.observaciones !== undefined) data.observaciones = cleanText(dto.observaciones);
    if (dto.esParrocoActual !== undefined) data.esParrocoActual = dto.esParrocoActual;
    if (dto.activo !== undefined) data.activo = dto.activo;

    return this.prisma.$transaction(async (tx) => {
      if (dto.esParrocoActual) {
        await tx.parroco.updateMany({
          where: { esParrocoActual: true, id: { not: id } },
          data: { esParrocoActual: false },
        });
      }

      return tx.parroco.update({ where: { id }, data });
    });
  }

  async toggleEstado(id: number, activo: boolean) {
    await this.findOne(id);
    return this.prisma.parroco.update({
      where: { id },
      data: {
        activo,
        ...(activo ? {} : { esParrocoActual: false }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.parroco.delete({ where: { id } });
  }
}
