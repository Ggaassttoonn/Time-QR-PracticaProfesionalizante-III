// =============================================================================
// ARCHIVO: backend/src/eventos/eventos.module.ts
// FUNCION: Modulo NestJS de gestion integral de eventos (/api/eventos).
// =============================================================================
import { Module } from '@nestjs/common';
import { EventosService } from './eventos.service';
import { EventosController } from './eventos.controller';
import { EventosRepository } from './eventos.repository';

@Module({
  providers: [EventosService, EventosRepository],
  controllers: [EventosController],
  exports: [EventosService, EventosRepository],
})
export class EventosModule {}
