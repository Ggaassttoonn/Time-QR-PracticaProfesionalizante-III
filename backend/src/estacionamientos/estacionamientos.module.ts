// =============================================================================
// ARCHIVO: backend/src/estacionamientos/estacionamientos.module.ts
// FUNCION: Modulo NestJS de playas y lugares de estacionamiento por evento.
// =============================================================================
import { Module } from '@nestjs/common';
import { EstacionamientosService } from './estacionamientos.service';
import { EstacionamientosController } from './estacionamientos.controller';
import { EstacionamientosRepository } from './estacionamientos.repository';

import { PagosModule } from '../pagos/pagos.module';
import { EventosModule } from '../eventos/eventos.module';

@Module({
  imports: [PagosModule, EventosModule],
  providers: [EstacionamientosService, EstacionamientosRepository],
  controllers: [EstacionamientosController],
  exports: [EstacionamientosService, EstacionamientosRepository],
})
export class EstacionamientosModule {}
