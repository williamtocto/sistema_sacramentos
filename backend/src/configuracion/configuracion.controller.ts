import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { TipoTramite } from '@prisma/client';
import { ConfiguracionService } from './configuracion.service';
import {
  CreateTipoArancelDto,
  UpdateConfiguracionParroquiaDto,
  UpdateTipoArancelDto,
} from './dto/configuracion.dto';

@Controller('configuracion')
export class ConfiguracionController {
  constructor(private readonly configuracionService: ConfiguracionService) {}

  @Get('resumen')
  getResumen() {
    return this.configuracionService.getResumenDashboard();
  }

  @Get('parroquia')
  getParroquia() {
    return this.configuracionService.getParroquia();
  }

  @Put('parroquia')
  updateParroquia(@Body() dto: UpdateConfiguracionParroquiaDto) {
    return this.configuracionService.updateParroquia(dto);
  }

  @Get('aranceles')
  findAllAranceles(
    @Query('soloActivos') soloActivos?: string,
    @Query('categoria') categoria?: TipoTramite,
  ) {
    return this.configuracionService.findAllAranceles(soloActivos === 'true', categoria);
  }

  @Post('aranceles')
  createArancel(@Body() dto: CreateTipoArancelDto) {
    return this.configuracionService.createArancel(dto);
  }

  @Patch('aranceles/:id')
  updateArancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTipoArancelDto,
  ) {
    return this.configuracionService.updateArancel(id, dto);
  }

  @Delete('aranceles/:id')
  removeArancel(@Param('id', ParseIntPipe) id: number) {
    return this.configuracionService.removeArancel(id);
  }
}
