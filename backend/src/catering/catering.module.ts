// =============================================================================
// ARCHIVO: backend/src/catering/catering.module.ts
// FUNCION: Modulo NestJS de gestion y validacion de catering por evento.
// =============================================================================
import { Module } from '@nestjs/common';
import { CateringService } from './catering.service';
import { CateringController } from './catering.controller';
import { CateringRepository } from './catering.repository';
import { EventosModule } from '../eventos/eventos.module';
import { PagosModule } from '../pagos/pagos.module';

@Module({
  imports: [EventosModule, PagosModule],
  providers: [CateringService, CateringRepository],
  controllers: [CateringController],
  exports: [CateringService, CateringRepository],
})
export class CateringModule {}
