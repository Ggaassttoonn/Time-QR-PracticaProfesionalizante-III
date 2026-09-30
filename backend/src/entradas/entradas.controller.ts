import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { EntradasService } from './entradas.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario, EntradaStatus } from '../common/domain.types';

const ENTRADA_STATUSES: EntradaStatus[] = ['valida', 'usada', 'expirada'];

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class EntradasController {
  constructor(private readonly entradasService: EntradasService) {}

  @Post('eventos/:id/entradas')
  async create(@CurrentUser() user: Usuario, @Param('id') eventoId: string) {
    const entrada = await this.entradasService.create(user, eventoId);
    const entradaConNombre = await this.entradasService.findByToken(
      entrada.token,
    );
    return { entrada: entradaConNombre };
  }

  @Get('entradas')
  @Roles('admin', 'organizer')
  async list(
    @CurrentUser() user: Usuario,
    @Query('evento_id') eventoId?: string,
    @Query('status') status?: string,
  ) {
    const validStatus =
      status && ENTRADA_STATUSES.includes(status as EntradaStatus)
        ? (status as EntradaStatus)
        : undefined;
    return this.entradasService.list(user, eventoId, validStatus);
  }

  @Get('entrada/:token')
  async findByToken(@Param('token') token: string) {
    return this.entradasService.findByToken(token);
  }

  @Post('entrada/:token/usar')
  @Roles('admin', 'organizer', 'staff')
  async usar(@CurrentUser() user: Usuario, @Param('token') token: string) {
    return this.entradasService.usar(user, token);
  }

  @Post('entrada/:token/expirar')
  @Roles('admin', 'organizer')
  async expirar(@CurrentUser() user: Usuario, @Param('token') token: string) {
    return this.entradasService.expirar(user, token);
  }
}
