// =============================================================================
// ARCHIVO: backend/src/entradas/entradas.controller.ts
// FUNCION: Controlador de entradas/tickets (/api/entradas y /api/entrada/:token).
// Maneja emision de entradas, consulta publica por token, imagen QR y validacion
// o expiracion en puerta por personal autorizado (staff/organizer/admin).
// =============================================================================
import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { getPublicOrigin } from '../common/helpers/public-origin.helper';
import { EntradasService } from './entradas.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario, EntradaStatus } from '../common/domain.types';

const ENTRADA_STATUSES: EntradaStatus[] = [
  'valida',
  'usada',
  'expirada',
  'cancelada',
];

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

  @Get('entrada/:token/qr')
  async getQr(
    @Param('token', new ParseUUIDPipe({ version: '4' })) token: string,
    @Query('format') format: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const origin = getPublicOrigin(req);
    if (format === 'png') {
      const buffer = await this.entradasService.generarQrBuffer(token, origin);
      res.setHeader('Content-Type', 'image/png');
      res.end(buffer);
      return;
    }
    const data = await this.entradasService.generarQr(token, origin);
    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.send(data.svg);
      return;
    }
    return data;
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
