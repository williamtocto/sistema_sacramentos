import { Module } from '@nestjs/common';
import { ConfirmacionesController } from './confirmaciones.controller';
import { ConfirmacionesService } from './confirmaciones.service';

@Module({
  controllers: [ConfirmacionesController],
  providers: [ConfirmacionesService],
})
export class ConfirmacionesModule {}
