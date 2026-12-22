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
import { BautizosService } from './bautizos.service';
import { CreateBautizoDto, UpdateBautizoDto } from './dto/bautizo.dto';

@Controller('bautizos')
export class BautizosController {
  constructor(private readonly bautizosService: BautizosService) {}

  @Get()
  findAll(@Query('q') q?: string, @Query('libro') libro?: string) {
    return this.bautizosService.findAll(q, libro);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.bautizosService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateBautizoDto) {
    return this.bautizosService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBautizoDto) {
    return this.bautizosService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.bautizosService.remove(id);
  }
}
