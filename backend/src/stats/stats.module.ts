// =============================================================================
// ARCHIVO: backend/src/stats/stats.module.ts
// FUNCION: Modulo NestJS de estadisticas, metricas de asistencia e historial.
// =============================================================================
import { Module } from '@nestjs/common';
import { StatsService } from './stats.service';
import { StatsController } from './stats.controller';
import { AccesosRepository } from './accesos.repository';
import { EventosModule } from '../eventos/eventos.module';
import { EntradasModule } from '../entradas/entradas.module';

@Module({
  imports: [EventosModule, EntradasModule],
  providers: [StatsService, AccesosRepository],
  controllers: [StatsController],
})
export class StatsModule {}
