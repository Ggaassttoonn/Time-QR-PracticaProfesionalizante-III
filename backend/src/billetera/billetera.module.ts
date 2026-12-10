// =============================================================================
// ARCHIVO: backend/src/billetera/billetera.module.ts
// FUNCION: Modulo NestJS de la billetera unificada (/api/billetera).
// Integra PagosModule, EntradasModule, CateringModule y EstacionamientosModule.
// =============================================================================
import { Module } from '@nestjs/common';
import { BilleteraService } from './billetera.service';
import { BilleteraController } from './billetera.controller';
import { PagosModule } from '../pagos/pagos.module';
import { EntradasModule } from '../entradas/entradas.module';
import { CateringModule } from '../catering/catering.module';
import { EstacionamientosModule } from '../estacionamientos/estacionamientos.module';

@Module({
  imports: [
    PagosModule,
    EntradasModule,
    CateringModule,
    EstacionamientosModule,
  ],
  providers: [BilleteraService],
  controllers: [BilleteraController],
})
export class BilleteraModule {}
