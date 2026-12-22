import { Module } from '@nestjs/common';
import { ParrocosController } from './parrocos.controller';
import { ParrocosService } from './parrocos.service';

@Module({
  controllers: [ParrocosController],
  providers: [ParrocosService],
  exports: [ParrocosService],
})
export class ParrocosModule {}
