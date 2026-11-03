import { Module } from '@nestjs/common';
import { EstacionamientosService } from './estacionamientos.service';
import { EstacionamientosController } from './estacionamientos.controller';
import { EstacionamientosRepository } from './estacionamientos.repository';

import { PagosModule } from '../pagos/pagos.module';

@Module({
  imports: [PagosModule],
  providers: [EstacionamientosService, EstacionamientosRepository],
  controllers: [EstacionamientosController],
  exports: [EstacionamientosService, EstacionamientosRepository],
})
export class EstacionamientosModule {}
