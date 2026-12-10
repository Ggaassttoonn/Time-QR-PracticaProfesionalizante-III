// =============================================================================
// ARCHIVO: backend/src/ai/ai.controller.ts
// FUNCION: Controlador del asistente de IA (/api/ai/chat).
// Recibe consultas del usuario desde el panel y delega la respuesta en AiService.
// =============================================================================
import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';

type AiChatBody = { prompt?: unknown; question?: unknown };

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  async chat(@Body() body: AiChatBody | undefined) {
    const { prompt, question } = body || {};
    const pick = (v: unknown): string => (typeof v === 'string' ? v : '');
    const query = pick(question) || pick(prompt);
    return this.aiService.chat(query);
  }
}
