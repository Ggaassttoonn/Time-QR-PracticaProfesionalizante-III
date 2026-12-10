// =============================================================================
// ARCHIVO: backend/src/time/time.module.ts
// FUNCION: Modulo NestJS del endpoint publico de salud y hora (/api/time).
// =============================================================================
import { Module } from '@nestjs/common';
import { TimeController } from './time.controller';

@Module({
  controllers: [TimeController],
})
export class TimeModule {}
