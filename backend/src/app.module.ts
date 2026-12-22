import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { PersonasModule } from './personas/personas.module';
import { ParrocosModule } from './parrocos/parrocos.module';
import { ConfiguracionModule } from './configuracion/configuracion.module';
import { BautizosModule } from './bautizos/bautizos.module';
import { ComunionesModule } from './comuniones/comuniones.module';
import { ConfirmacionesModule } from './confirmaciones/confirmaciones.module';
import { MatrimoniosModule } from './matrimonios/matrimonios.module';
import { DefuncionesModule } from './defunciones/defunciones.module';
import { DocumentosModule } from './documentos/documentos.module';

@Module({
  imports: [
    PrismaModule,
    PersonasModule,
    ParrocosModule,
    ConfiguracionModule,
    BautizosModule,
    ComunionesModule,
    ConfirmacionesModule,
    MatrimoniosModule,
    DefuncionesModule,
    DocumentosModule,
  ],
})
export class AppModule {}
