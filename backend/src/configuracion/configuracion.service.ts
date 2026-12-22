import { Injectable, NotFoundException } from '@nestjs/common';
import { EstadoPago, TipoTramite } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateTipoArancelDto,
  UpdateConfiguracionParroquiaDto,
  UpdateTipoArancelDto,
} from './dto/configuracion.dto';
import { cleanText } from '../common/helpers/sacramento-persistence.helper';

@Injectable()
export class ConfiguracionService {
  constructor(private readonly prisma: PrismaService) {}

  async getParroquia() {
    let config = await this.prisma.configuracionParroquia.findUnique({
      where: { id: 1 },
    });
    if (!config) {
      config = await this.prisma.configuracionParroquia.create({
        data: { id: 1 },
      });
    }
    return config;
  }

  async updateParroquia(dto: UpdateConfiguracionParroquiaDto) {
    await this.getParroquia();
    return this.prisma.configuracionParroquia.update({
      where: { id: 1 },
      data: {
        ...(dto.nombreParroquia !== undefined && { nombreParroquia: dto.nombreParroquia.trim() }),
        ...(dto.arquidiocesis !== undefined && { arquidiocesis: dto.arquidiocesis.trim() }),
        ...(dto.iglesiaPorDefecto !== undefined && {
          iglesiaPorDefecto: dto.iglesiaPorDefecto.trim(),
        }),
        ...(dto.parroquiaCivil !== undefined && { parroquiaCivil: dto.parroquiaCivil.trim() }),
        ...(dto.ciudad !== undefined && { ciudad: dto.ciudad.trim() }),
        ...(dto.pais !== undefined && { pais: dto.pais.trim() }),
        ...(dto.direccion !== undefined && { direccion: cleanText(dto.direccion) }),
        ...(dto.telefono !== undefined && { telefono: cleanText(dto.telefono) }),
        ...(dto.movil !== undefined && { movil: cleanText(dto.movil) }),
        ...(dto.correo !== undefined && { correo: cleanText(dto.correo) }),
        ...(dto.ruc !== undefined && { ruc: cleanText(dto.ruc) }),
        ...(dto.pieCertificado !== undefined && { pieCertificado: cleanText(dto.pieCertificado) }),
      },
    });
  }

  findAllAranceles(soloActivos?: boolean, categoria?: TipoTramite) {
    return this.prisma.tipoArancel.findMany({
      where: {
        ...(soloActivos ? { activo: true } : {}),
        ...(categoria ? { categoria } : {}),
      },
      orderBy: [{ categoria: 'asc' }, { nombre: 'asc' }],
    });
  }

  createArancel(dto: CreateTipoArancelDto) {
    return this.prisma.tipoArancel.create({
      data: {
        codigo: dto.codigo.trim().toUpperCase(),
        nombre: dto.nombre.trim(),
        categoria: dto.categoria,
        valor: dto.valor,
        descripcion: cleanText(dto.descripcion),
        activo: dto.activo ?? true,
      },
    });
  }

  async updateArancel(id: number, dto: UpdateTipoArancelDto) {
    const existe = await this.prisma.tipoArancel.findUnique({ where: { id } });
    if (!existe) {
      throw new NotFoundException(`No se encontró el arancel con ID #${id}.`);
    }
    return this.prisma.tipoArancel.update({
      where: { id },
      data: {
        ...(dto.codigo !== undefined && { codigo: dto.codigo.trim().toUpperCase() }),
        ...(dto.nombre !== undefined && { nombre: dto.nombre.trim() }),
        ...(dto.categoria !== undefined && { categoria: dto.categoria }),
        ...(dto.valor !== undefined && { valor: dto.valor }),
        ...(dto.descripcion !== undefined && { descripcion: cleanText(dto.descripcion) }),
        ...(dto.activo !== undefined && { activo: dto.activo }),
      },
    });
  }

  async removeArancel(id: number) {
    const existe = await this.prisma.tipoArancel.findUnique({ where: { id } });
    if (!existe) {
      throw new NotFoundException(`No se encontró el arancel con ID #${id}.`);
    }
    return this.prisma.tipoArancel.delete({ where: { id } });
  }

  async getResumenDashboard() {
    const [
      totalPersonas,
      totalBautizos,
      totalComuniones,
      totalConfirmaciones,
      totalMatrimonios,
      totalDefunciones,
      parrocosActivos,
      pagosAggregate,
      pagosExonerados,
      configuracion,
    ] = await Promise.all([
      this.prisma.persona.count(),
      this.prisma.bautizo.count(),
      this.prisma.comunion.count(),
      this.prisma.confirmacion.count(),
      this.prisma.matrimonio.count(),
      this.prisma.defuncion.count(),
      this.prisma.parroco.count({ where: { activo: true } }),
      this.prisma.registroPago.aggregate({
        where: { estado: EstadoPago.PAGADO },
        _sum: { monto: true },
        _count: { id: true },
      }),
      this.prisma.registroPago.count({ where: { estado: EstadoPago.EXONERADO } }),
      this.getParroquia(),
    ]);

    return {
      totalPersonas,
      totalBautizos,
      totalComuniones,
      totalConfirmaciones,
      totalMatrimonios,
      totalDefunciones,
      parrocosActivos,
      totalRecaudado: Number(pagosAggregate._sum.monto ?? 0),
      tramitesPagados: pagosAggregate._count.id,
      tramitesExonerados: pagosExonerados,
      configuracion,
    };
  }
}
