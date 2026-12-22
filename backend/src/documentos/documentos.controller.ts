import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { DocumentosService } from './documentos.service';
import {
  CreateCertificadoMatrimonioDto,
  CreateCertificadoSolteriaDto,
  UpdateCertificadoMatrimonioDto,
  UpdateCertificadoSolteriaDto,
} from './dto/documento.dto';

@Controller('documentos')
export class DocumentosController {
  constructor(private readonly documentosService: DocumentosService) {}

  // --- Certificados de Soltería ---
  @Get('solterias')
  findAllSolterias(@Query('q') q?: string) {
    return this.documentosService.findAllSolterias(q);
  }

  @Post('solterias')
  createSolteria(@Body() dto: CreateCertificadoSolteriaDto) {
    return this.documentosService.createSolteria(dto);
  }

  @Patch('solterias/:id')
  updateSolteria(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCertificadoSolteriaDto,
  ) {
    return this.documentosService.updateSolteria(id, dto);
  }

  @Delete('solterias/:id')
  removeSolteria(@Param('id', ParseIntPipe) id: number) {
    return this.documentosService.removeSolteria(id);
  }

  // --- Certificados de Matrimonio (emitidos / formulario rápido) ---
  @Get('certificados-matrimonio')
  findAllCertificadosMatrimonio(@Query('q') q?: string) {
    return this.documentosService.findAllCertificadosMatrimonio(q);
  }

  @Post('certificados-matrimonio')
  createCertificadoMatrimonio(@Body() dto: CreateCertificadoMatrimonioDto) {
    return this.documentosService.createCertificadoMatrimonio(dto);
  }

  @Patch('certificados-matrimonio/:id')
  updateCertificadoMatrimonio(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCertificadoMatrimonioDto,
  ) {
    return this.documentosService.updateCertificadoMatrimonio(id, dto);
  }

  @Delete('certificados-matrimonio/:id')
  removeCertificadoMatrimonio(@Param('id', ParseIntPipe) id: number) {
    return this.documentosService.removeCertificadoMatrimonio(id);
  }
}
