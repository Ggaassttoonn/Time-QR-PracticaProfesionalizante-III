import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
} from '@nestjs/common';
import { EntradasService } from './entradas.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario, EntradaStatus } from '../common/domain.types';

const ENTRADA_STATUSES: EntradaStatus[] = ['valida', 'usada', 'expirada'];

@Controller()
export class EntradasController {
  constructor(private readonly entradasService: EntradasService) {}

  @Post('eventos/:id/entradas')
  @UseGuards(JwtAuthGuard, RolesGuard)
  async create(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) eventoId: string,
  ) {
    const entrada = await this.entradasService.create(user, eventoId);
    const entradaConNombre = await this.entradasService.findByToken(
      entrada.token,
    );
    return { entrada: entradaConNombre };
  }

  @Get('entradas')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'organizer')
  async list(
    @CurrentUser() user: Usuario,
    @Query('evento_id', new ParseUUIDPipe({ version: '4', optional: true }))
    eventoId?: string,
    @Query('status') status?: string,
  ) {
    const validStatus =
      status && ENTRADA_STATUSES.includes(status as EntradaStatus)
        ? (status as EntradaStatus)
        : undefined;
    return this.entradasService.list(user, eventoId, validStatus);
  }

  @Get('entrada/:token')
  async findByToken(
    @Param('token', new ParseUUIDPipe({ version: '4' })) token: string,
  ) {
    return this.entradasService.findByToken(token);
  }

  @Post('entrada/:token/usar')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'organizer', 'staff')
  async usar(
    @CurrentUser() user: Usuario,
    @Param('token', new ParseUUIDPipe({ version: '4' })) token: string,
  ) {
    return this.entradasService.usar(user, token);
  }

  @Post('entrada/:token/expirar')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'organizer')
  async expirar(
    @CurrentUser() user: Usuario,
    @Param('token', new ParseUUIDPipe({ version: '4' })) token: string,
  ) {
    return this.entradasService.expirar(user, token);
  }
}
