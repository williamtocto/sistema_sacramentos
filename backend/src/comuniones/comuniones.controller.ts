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
import { ComunionesService } from './comuniones.service';
import { CreateComunionDto, UpdateComunionDto } from './dto/comunion.dto';

@Controller('comuniones')
export class ComunionesController {
  constructor(private readonly comunionesService: ComunionesService) {}

  @Get()
  findAll(@Query('q') q?: string, @Query('libro') libro?: string) {
    return this.comunionesService.findAll(q, libro);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.comunionesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateComunionDto) {
    return this.comunionesService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateComunionDto) {
    return this.comunionesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.comunionesService.remove(id);
  }
}
