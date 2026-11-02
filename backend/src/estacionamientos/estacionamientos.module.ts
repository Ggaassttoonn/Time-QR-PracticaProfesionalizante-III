import { Module } from '@nestjs/common';
import { EstacionamientosService } from './estacionamientos.service';
import { EstacionamientosController } from './estacionamientos.controller';
import { EstacionamientosRepository } from './estacionamientos.repository';

@Module({
  providers: [EstacionamientosService, EstacionamientosRepository],
  controllers: [EstacionamientosController],
  exports: [EstacionamientosService, EstacionamientosRepository],
})
export class EstacionamientosModule {}
