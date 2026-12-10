// =============================================================================
// ARCHIVO: backend/src/time/time.controller.ts
// FUNCION: Endpoint de diagnostico y salud del servidor (GET /api/time).
// Devuelve fecha/hora ISO, timestamp y zona horaria para verificar que el backend responde.
// =============================================================================
import { Controller, Get } from '@nestjs/common';

@Controller('time')
export class TimeController {
  @Get()
  getTime() {
    const now = new Date();
    return {
      service: 'time-qr-backend',
      datetime: now.toISOString(),
      timestamp: now.getTime(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
  }
}
