// =============================================================================
// ARCHIVO: backend/src/pagos/pagos.module.ts
// FUNCION: Modulo NestJS de pasarela de pagos y webhooks (/api/pagos).
// =============================================================================
import { Module } from '@nestjs/common';
import { PagosService } from './pagos.service';
import { PagosController } from './pagos.controller';
import { PagosRepository } from './pagos.repository';
import { WebhookNotificacionesRepository } from './webhook-notificaciones.repository';
import { EventosModule } from '../eventos/eventos.module';
import { EntradasModule } from '../entradas/entradas.module';

@Module({
  imports: [EventosModule, EntradasModule],
  providers: [PagosService, PagosRepository, WebhookNotificacionesRepository],
  controllers: [PagosController],
  exports: [PagosService, PagosRepository, WebhookNotificacionesRepository],
})
export class PagosModule {}
