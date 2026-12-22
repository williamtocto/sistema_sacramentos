import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCertificadoMatrimonioDto,
  CreateCertificadoSolteriaDto,
  UpdateCertificadoMatrimonioDto,
  UpdateCertificadoSolteriaDto,
} from './dto/documento.dto';
import {
  cleanText,
  parseOptionalDate,
} from '../common/helpers/sacramento-persistence.helper';

@Injectable()
export class DocumentosService {
  constructor(private readonly prisma: PrismaService) {}

  // =========================================================================
  // CERTIFICADOS DE SOLTERÍA
  // =========================================================================

  findAllSolterias(q?: string) {
    const query = q?.trim();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const where: Prisma.CertificadoSolteriaWhereInput =
      tokens.length > 0
        ? {
            AND: tokens.map((token) => ({
              OR: [
                { solicitante: { contains: token, mode: 'insensitive' } },
                { parejaNombre: { contains: token, mode: 'insensitive' } },
                { testigo1: { contains: token, mode: 'insensitive' } },
                { testigo2: { contains: token, mode: 'insensitive' } },
                { parroquiaDomicilio: { contains: token, mode: 'insensitive' } },
                { parejaParroquia: { contains: token, mode: 'insensitive' } },
              ],
            })),
          }
        : {};

    return this.prisma.certificadoSolteria.findMany({
      where,
      include: { parroco: true },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  createSolteria(dto: CreateCertificadoSolteriaDto) {
    return this.prisma.certificadoSolteria.create({
      data: {
        tratamientoSolicitante: cleanText(dto.tratamientoSolicitante) || 'Sr.',
        solicitante: dto.solicitante.trim().toUpperCase(),
        tratamientoTestigo1: cleanText(dto.tratamientoTestigo1) || 'Sr.',
        testigo1: dto.testigo1.trim().toUpperCase(),
        tratamientoTestigo2: cleanText(dto.tratamientoTestigo2) || 'Sr.',
        testigo2: dto.testigo2.trim().toUpperCase(),
        parroquiaDomicilio:
          cleanText(dto.parroquiaDomicilio)?.toUpperCase() || 'SAN PEDRO DE SAYAUSÍ',
        aniosDomicilio: cleanText(dto.aniosDomicilio),
        estadoCivil: cleanText(dto.estadoCivil)?.toUpperCase() || 'SOLTERO',
        tratamientoPareja: cleanText(dto.tratamientoPareja) || 'Srta.',
        parejaNombre: dto.parejaNombre.trim().toUpperCase(),
        parejaParroquia: cleanText(dto.parejaParroquia)?.toUpperCase() ?? null,
        impedimentoTexto: cleanText(dto.impedimentoTexto)?.toUpperCase() || 'NO',
        fechaEmision: parseOptionalDate(dto.fechaEmision) ?? new Date(),
        parrocoId: dto.parrocoId ?? null,
        observaciones: cleanText(dto.observaciones),
      },
      include: { parroco: true },
    });
  }

  async updateSolteria(id: number, dto: UpdateCertificadoSolteriaDto) {
    const existe = await this.prisma.certificadoSolteria.findUnique({ where: { id } });
    if (!existe) {
      throw new NotFoundException(`Certificado de Soltería #${id} no encontrado.`);
    }

    return this.prisma.certificadoSolteria.update({
      where: { id },
      data: {
        tratamientoSolicitante: cleanText(dto.tratamientoSolicitante) || 'Sr.',
        solicitante: dto.solicitante.trim().toUpperCase(),
        tratamientoTestigo1: cleanText(dto.tratamientoTestigo1) || 'Sr.',
        testigo1: dto.testigo1.trim().toUpperCase(),
        tratamientoTestigo2: cleanText(dto.tratamientoTestigo2) || 'Sr.',
        testigo2: dto.testigo2.trim().toUpperCase(),
        parroquiaDomicilio:
          cleanText(dto.parroquiaDomicilio)?.toUpperCase() || 'SAN PEDRO DE SAYAUSÍ',
        aniosDomicilio: cleanText(dto.aniosDomicilio),
        estadoCivil: cleanText(dto.estadoCivil)?.toUpperCase() || 'SOLTERO',
        tratamientoPareja: cleanText(dto.tratamientoPareja) || 'Srta.',
        parejaNombre: dto.parejaNombre.trim().toUpperCase(),
        parejaParroquia: cleanText(dto.parejaParroquia)?.toUpperCase() ?? null,
        impedimentoTexto: cleanText(dto.impedimentoTexto)?.toUpperCase() || 'NO',
        fechaEmision: parseOptionalDate(dto.fechaEmision) ?? existe.fechaEmision,
        parrocoId: dto.parrocoId ?? null,
        observaciones: cleanText(dto.observaciones),
      },
      include: { parroco: true },
    });
  }

  async removeSolteria(id: number) {
    const existe = await this.prisma.certificadoSolteria.findUnique({ where: { id } });
    if (!existe) {
      throw new NotFoundException(`Certificado de Soltería #${id} no encontrado.`);
    }
    return this.prisma.certificadoSolteria.delete({ where: { id } });
  }

  // =========================================================================
  // CERTIFICADOS DE MATRIMONIO (FORMULARIO RÁPIDO / EMITIDOS)
  // =========================================================================

  findAllCertificadosMatrimonio(q?: string) {
    const query = q?.trim();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const where: Prisma.CertificadoMatrimonioEmitidoWhereInput =
      tokens.length > 0
        ? {
            AND: tokens.map((token) => ({
              OR: [
                { esposoNombre: { contains: token, mode: 'insensitive' } },
                { esposaNombre: { contains: token, mode: 'insensitive' } },
                { tomo: { contains: token, mode: 'insensitive' } },
                { folio: { contains: token, mode: 'insensitive' } },
                { numero: { contains: token, mode: 'insensitive' } },
                { parroquiaCelebracion: { contains: token, mode: 'insensitive' } },
                { ministroCelebrante: { contains: token, mode: 'insensitive' } },
              ],
            })),
          }
        : {};

    return this.prisma.certificadoMatrimonioEmitido.findMany({
      where,
      include: { parroco: true },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  createCertificadoMatrimonio(dto: CreateCertificadoMatrimonioDto) {
    return this.prisma.certificadoMatrimonioEmitido.create({
      data: {
        matrimonioId: dto.matrimonioId ?? null,
        tomo: dto.tomo.trim(),
        folio: dto.folio.trim(),
        numero: dto.numero.trim(),
        esposoNombre: dto.esposoNombre.trim().toUpperCase(),
        esposaNombre: dto.esposaNombre.trim().toUpperCase(),
        parroquiaCelebracion:
          cleanText(dto.parroquiaCelebracion)?.toUpperCase() || 'SAN PEDRO DE SAYAUSÍ',
        fechaMatrimonio: new Date(dto.fechaMatrimonio),
        ministroCelebrante: cleanText(dto.ministroCelebrante)?.toUpperCase() ?? null,
        testigosTexto: cleanText(dto.testigosTexto)?.toUpperCase() ?? null,
        padrinosTexto: cleanText(dto.padrinosTexto)?.toUpperCase() ?? null,
        rcLugar: cleanText(dto.rcLugar)?.toUpperCase() ?? null,
        rcAnio: cleanText(dto.rcAnio),
        rcTomo: cleanText(dto.rcTomo),
        rcFolio: cleanText(dto.rcFolio),
        rcNumero: cleanText(dto.rcNumero),
        lugarEmision: cleanText(dto.lugarEmision)?.toUpperCase() ?? null,
        fechaEmision: parseOptionalDate(dto.fechaEmision) ?? new Date(),
        parrocoId: dto.parrocoId ?? null,
        observaciones: cleanText(dto.observaciones),
      },
      include: { parroco: true },
    });
  }

  async updateCertificadoMatrimonio(id: number, dto: UpdateCertificadoMatrimonioDto) {
    const existe = await this.prisma.certificadoMatrimonioEmitido.findUnique({
      where: { id },
    });
    if (!existe) {
      throw new NotFoundException(`Certificado de Matrimonio #${id} no encontrado.`);
    }

    return this.prisma.certificadoMatrimonioEmitido.update({
      where: { id },
      data: {
        matrimonioId: dto.matrimonioId ?? null,
        tomo: dto.tomo.trim(),
        folio: dto.folio.trim(),
        numero: dto.numero.trim(),
        esposoNombre: dto.esposoNombre.trim().toUpperCase(),
        esposaNombre: dto.esposaNombre.trim().toUpperCase(),
        parroquiaCelebracion:
          cleanText(dto.parroquiaCelebracion)?.toUpperCase() || 'SAN PEDRO DE SAYAUSÍ',
        fechaMatrimonio: new Date(dto.fechaMatrimonio),
        ministroCelebrante: cleanText(dto.ministroCelebrante)?.toUpperCase() ?? null,
        testigosTexto: cleanText(dto.testigosTexto)?.toUpperCase() ?? null,
        padrinosTexto: cleanText(dto.padrinosTexto)?.toUpperCase() ?? null,
        rcLugar: cleanText(dto.rcLugar)?.toUpperCase() ?? null,
        rcAnio: cleanText(dto.rcAnio),
        rcTomo: cleanText(dto.rcTomo),
        rcFolio: cleanText(dto.rcFolio),
        rcNumero: cleanText(dto.rcNumero),
        lugarEmision: cleanText(dto.lugarEmision)?.toUpperCase() ?? null,
        fechaEmision: parseOptionalDate(dto.fechaEmision) ?? existe.fechaEmision,
        parrocoId: dto.parrocoId ?? null,
        observaciones: cleanText(dto.observaciones),
      },
      include: { parroco: true },
    });
  }

  async removeCertificadoMatrimonio(id: number) {
    const existe = await this.prisma.certificadoMatrimonioEmitido.findUnique({
      where: { id },
    });
    if (!existe) {
      throw new NotFoundException(`Certificado de Matrimonio #${id} no encontrado.`);
    }
    return this.prisma.certificadoMatrimonioEmitido.delete({ where: { id } });
  }
}
