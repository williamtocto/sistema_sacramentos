import { Module } from '@nestjs/common';
import { BautizosController } from './bautizos.controller';
import { BautizosService } from './bautizos.service';

@Module({
  controllers: [BautizosController],
  providers: [BautizosService],
})
export class BautizosModule {}
