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
import { ConfirmacionesService } from './confirmaciones.service';
import {
  CreateConfirmacionDto,
  UpdateConfirmacionDto,
} from './dto/confirmacion.dto';

@Controller('confirmaciones')
export class ConfirmacionesController {
  constructor(private readonly confirmacionesService: ConfirmacionesService) {}

  @Get()
  findAll(@Query('q') q?: string, @Query('libro') libro?: string) {
    return this.confirmacionesService.findAll(q, libro);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.confirmacionesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateConfirmacionDto) {
    return this.confirmacionesService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateConfirmacionDto,
  ) {
    return this.confirmacionesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.confirmacionesService.remove(id);
  }
}
