// =============================================================================
// ARCHIVO: backend/src/entradas/entradas.module.ts
// FUNCION: Modulo NestJS de emision, consulta y validacion de entradas QR.
// =============================================================================
import { Module } from '@nestjs/common';
import { EntradasService } from './entradas.service';
import { EntradasController } from './entradas.controller';
import { EntradasRepository } from './entradas.repository';
import { EventosModule } from '../eventos/eventos.module';

@Module({
  imports: [EventosModule],
  providers: [EntradasService, EntradasRepository],
  controllers: [EntradasController],
  exports: [EntradasService, EntradasRepository],
})
export class EntradasModule {}
