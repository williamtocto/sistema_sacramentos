import { Module } from '@nestjs/common';
import { ComunionesController } from './comuniones.controller';
import { ComunionesService } from './comuniones.service';

@Module({
  controllers: [ComunionesController],
  providers: [ComunionesService],
})
export class ComunionesModule {}
