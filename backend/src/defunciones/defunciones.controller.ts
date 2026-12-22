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
import { DefuncionesService } from './defunciones.service';
import { CreateDefuncionDto, UpdateDefuncionDto } from './dto/defuncion.dto';

@Controller('defunciones')
export class DefuncionesController {
  constructor(private readonly defuncionesService: DefuncionesService) {}

  @Get()
  findAll(@Query('q') q?: string, @Query('libro') libro?: string) {
    return this.defuncionesService.findAll(q, libro);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.defuncionesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateDefuncionDto) {
    return this.defuncionesService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDefuncionDto,
  ) {
    return this.defuncionesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.defuncionesService.remove(id);
  }
}
