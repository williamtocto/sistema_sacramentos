import { Module } from '@nestjs/common';
import { DefuncionesController } from './defunciones.controller';
import { DefuncionesService } from './defunciones.service';

@Module({
  controllers: [DefuncionesController],
  providers: [DefuncionesService],
})
export class DefuncionesModule {}
