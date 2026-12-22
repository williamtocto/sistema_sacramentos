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
import { MatrimoniosService } from './matrimonios.service';
import {
  CreateAvisoMatrimonioDto,
  CreateMatrimonioDto,
  CreateNotificacionMatrimonioDto,
  UpdateAvisoMatrimonioDto,
  UpdateMatrimonioDto,
  UpdateNotificacionMatrimonioDto,
} from './dto/matrimonio.dto';

@Controller('matrimonios')
export class MatrimoniosController {
  constructor(private readonly matrimoniosService: MatrimoniosService) {}

  // --- Notificaciones (rutas estáticas antes de :id) ---
  @Get('notificaciones/lista')
  findAllNotificaciones(@Query('q') q?: string) {
    return this.matrimoniosService.findAllNotificaciones(q);
  }

  @Post('notificaciones')
  createNotificacion(@Body() dto: CreateNotificacionMatrimonioDto) {
    return this.matrimoniosService.createNotificacion(dto);
  }

  @Patch('notificaciones/:id')
  updateNotificacion(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateNotificacionMatrimonioDto,
  ) {
    return this.matrimoniosService.updateNotificacion(id, dto);
  }

  @Delete('notificaciones/:id')
  removeNotificacion(@Param('id', ParseIntPipe) id: number) {
    return this.matrimoniosService.removeNotificacion(id);
  }

  // --- Avisos (rutas estáticas antes de :id) ---
  @Get('avisos/lista')
  findAllAvisos(@Query('q') q?: string) {
    return this.matrimoniosService.findAllAvisos(q);
  }

  @Post('avisos')
  createAviso(@Body() dto: CreateAvisoMatrimonioDto) {
    return this.matrimoniosService.createAviso(dto);
  }

  @Patch('avisos/:id')
  updateAviso(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAvisoMatrimonioDto,
  ) {
    return this.matrimoniosService.updateAviso(id, dto);
  }

  @Delete('avisos/:id')
  removeAviso(@Param('id', ParseIntPipe) id: number) {
    return this.matrimoniosService.removeAviso(id);
  }

  // --- Actas de Matrimonio ---
  @Get()
  findAll(@Query('q') q?: string, @Query('libro') libro?: string) {
    return this.matrimoniosService.findAll(q, libro);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.matrimoniosService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateMatrimonioDto) {
    return this.matrimoniosService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMatrimonioDto,
  ) {
    return this.matrimoniosService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.matrimoniosService.remove(id);
  }
}
