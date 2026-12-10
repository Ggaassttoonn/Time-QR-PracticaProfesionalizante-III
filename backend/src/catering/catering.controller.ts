// =============================================================================
// ARCHIVO: backend/src/catering/catering.controller.ts
// FUNCION: Controlador del servicio de catering (/api/catering y /api/eventos/:id/catering).
// Administra menus/opciones por evento, compras, generacion de QR y validacion.
// =============================================================================
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Req,
  Res,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { getPublicOrigin } from '../common/helpers/public-origin.helper';
import { CateringService } from './catering.service';
import { PagosService } from '../pagos/pagos.service';
import { CreateCateringDto } from './dto/create-catering.dto';
import { UpdateCateringDto } from './dto/update-catering.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class CateringController {
  constructor(
    private readonly cateringService: CateringService,
    private readonly pagosService: PagosService,
  ) {}

  @Get('eventos/:id/catering')
  async listByEvento(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) eventoId: string,
  ) {
    const catering = await this.cateringService.listByEvento(user, eventoId);
    return { catering };
  }

  @Post('eventos/:id/catering')
  @Roles('admin', 'organizer')
  async create(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) eventoId: string,
    @Body() dto: CreateCateringDto,
  ) {
    const item = await this.cateringService.create(user, eventoId, dto);
    return { catering: item };
  }

  @Get('catering')
  async list(
    @CurrentUser() user: Usuario,
    @Query('evento_id', new ParseUUIDPipe({ version: '4', optional: true }))
    eventoId?: string,
    @Query('categoria') categoria?: string,
  ) {
    const catering = await this.cateringService.list(user, eventoId, categoria);
    return { catering };
  }

  @Get('catering/:id/qr')
  async getQr(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Query('format') format: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const origin = getPublicOrigin(req);
    if (format === 'png') {
      const buffer = await this.cateringService.getQrBuffer(user, id, origin);
      res.setHeader('Content-Type', 'image/png');
      res.end(buffer);
      return;
    }
    const data = await this.cateringService.getQr(user, id, origin);
    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.send(data.svg);
      return;
    }
    return data;
  }

  @Post('catering/:id/validar-qr')
  @HttpCode(200)
  @Roles('admin', 'organizer', 'staff')
  async validarQr(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.cateringService.validarQr(user, id);
  }

  @Post('catering/:id/pagos')
  async iniciarPago(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const { catering: item } = await this.cateringService.getById(user, id);
    return this.pagosService.iniciarPago(
      user,
      'catering',
      id,
      item.nombre,
      Number(item.precio),
      item.evento_id,
    );
  }

  @Patch('catering/:id')
  @Roles('admin', 'organizer')
  async update(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateCateringDto,
  ) {
    const item = await this.cateringService.update(user, id, dto);
    return { catering: item };
  }

  @Delete('catering/:id')
  @Roles('admin', 'organizer')
  async remove(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const result = await this.cateringService.remove(user, id);
    return result;
  }
}
