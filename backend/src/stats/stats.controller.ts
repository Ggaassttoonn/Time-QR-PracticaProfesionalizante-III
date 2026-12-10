// =============================================================================
// ARCHIVO: backend/src/stats/stats.controller.ts
// FUNCION: Controlador de metricas y auditoria de accesos (/api/stats y /api/eventos/:id/stats).
// Devuelve estadisticas de ocupacion/ventas e historial de escaneos en puerta.
// =============================================================================
import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('eventos/:id/stats')
  @Roles('admin', 'organizer')
  async getEventoStats(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.statsService.getEventoStats(user, id);
  }

  @Get('eventos/:id/accesos')
  @Roles('admin', 'organizer', 'staff')
  async getEventoAccesos(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.statsService.getEventoAccesos(user, id);
  }

  @Get('stats')
  @Roles('admin')
  async getGlobalStats() {
    return this.statsService.getGlobalStats();
  }
}
