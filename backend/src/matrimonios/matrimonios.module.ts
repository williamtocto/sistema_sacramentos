import { Module } from '@nestjs/common';
import { MatrimoniosController } from './matrimonios.controller';
import { MatrimoniosService } from './matrimonios.service';

@Module({
  controllers: [MatrimoniosController],
  providers: [MatrimoniosService],
})
export class MatrimoniosModule {}
