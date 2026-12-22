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
import { ParrocosService } from './parrocos.service';
import {
  CreateParrocoDto,
  ToggleEstadoParrocoDto,
  UpdateParrocoDto,
} from './dto/parroco.dto';

@Controller('parrocos')
export class ParrocosController {
  constructor(private readonly parrocosService: ParrocosService) {}

  @Get()
  findAll(@Query('soloActivos') soloActivos?: string, @Query('q') q?: string) {
    return this.parrocosService.findAll(soloActivos === 'true', q);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.parrocosService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateParrocoDto) {
    return this.parrocosService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateParrocoDto) {
    return this.parrocosService.update(id, dto);
  }

  @Patch(':id/estado')
  toggleEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ToggleEstadoParrocoDto,
  ) {
    return this.parrocosService.toggleEstado(id, dto.activo);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.parrocosService.remove(id);
  }
}
