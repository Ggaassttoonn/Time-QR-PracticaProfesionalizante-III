// =============================================================================
// ARCHIVO: backend/src/ai/ai.module.ts
// FUNCION: Modulo NestJS del asistente de inteligencia artificial (/api/ai).
// Registra AiController y AiService para responder consultas sobre Time QR.
// =============================================================================
import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
