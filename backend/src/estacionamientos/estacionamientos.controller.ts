// =============================================================================
// ARCHIVO: backend/src/estacionamientos/estacionamientos.controller.ts
// FUNCION: Controlador de estacionamientos (/api/estacionamientos).
// Gestiona playas/plazas asociadas a eventos, reserva y pago de lugares,
// emision de QR de estacionamiento y validacion de ingreso vehicular.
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
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { getPublicOrigin } from '../common/helpers/public-origin.helper';
import { EstacionamientosService } from './estacionamientos.service';
import { PagosService } from '../pagos/pagos.service';
import { CreateEstacionamientoDto } from './dto/create-estacionamiento.dto';
import { UpdateEstacionamientoDto } from './dto/update-estacionamiento.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario, EstacionamientoEstado } from '../common/domain.types';

const ESTADOS: EstacionamientoEstado[] = ['disponible', 'lleno', 'cerrado'];
const ACCIONES_QR = ['ingreso', 'egreso'] as const;

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class EstacionamientosController {
  constructor(
    private readonly estacionamientosService: EstacionamientosService,
    private readonly pagosService: PagosService,
  ) {}

  @Get('estacionamientos')
  async list(
    @Query('estado') estado?: string,
    @Query('search') search?: string,
    @Query('evento_id', new ParseUUIDPipe({ version: '4', optional: true }))
    eventoId?: string,
  ) {
    // El cast de tipos no valida nada: sin lista blanca, un valor basura
    // llega al enum de Postgres y revienta con 500.
    if (estado && !ESTADOS.includes(estado as EstacionamientoEstado)) {
      throw new BadRequestException('Estado invalido');
    }
    const estacionamientos = await this.estacionamientosService.list(
      estado as EstacionamientoEstado | undefined,
      search,
      eventoId,
    );
    return { estacionamientos };
  }

  @Get('eventos/:id/estacionamientos')
  async listByEvento(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) eventoId: string,
  ) {
    const estacionamientos = await this.estacionamientosService.listByEvento(
      user,
      eventoId,
    );
    return { estacionamientos };
  }

  @Get('estacionamientos/:id')
  async getById(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    const estacionamiento = await this.estacionamientosService.getById(id);
    return { estacionamiento };
  }

  @Get('estacionamientos/:id/qr')
  async getQr(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Query('format') format: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const origin = getPublicOrigin(req);
    if (format === 'png') {
      const buffer = await this.estacionamientosService.getQrBuffer(id, origin);
      res.setHeader('Content-Type', 'image/png');
      res.end(buffer);
      return;
    }
    const data = await this.estacionamientosService.getQr(id, origin);
    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.send(data.svg);
      return;
    }
    return data;
  }

  @Post('estacionamientos/:id/validar-qr')
  @HttpCode(200)
  @Roles('admin', 'organizer', 'staff')
  async validarQr(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() body?: { accion?: string },
  ) {
    const accionRaw = body?.accion ?? 'ingreso';
    if (!ACCIONES_QR.includes(accionRaw as (typeof ACCIONES_QR)[number])) {
      throw new BadRequestException('accion invalida');
    }
    return this.estacionamientosService.validarQr(
      user,
      id,
      accionRaw as 'ingreso' | 'egreso',
    );
  }

  @Post('estacionamientos/:id/pagos')
  async iniciarPago(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const item = await this.estacionamientosService.getById(id);
    return this.pagosService.iniciarPago(
      user,
      'estacionamiento',
      id,
      item.nombre,
      Number(item.precio ?? 0),
      item.evento_id,
    );
  }

  @Post('estacionamientos/lugares/:id/pagos')
  async iniciarPagoLugar(
    @CurrentUser() user: Usuario,
    @Param('id') id: string,
    @Body()
    body: {
      precio?: number;
      estacionamientoId?: string;
      eventoId?: string;
      nombre?: string;
    },
  ) {
    // Si viene el id de la entidad real, el precio se toma del backend (no
    // del cliente): evita que un navegador con un precio viejo cacheado -o
    // uno manipulado a mano- cobre un monto distinto al que fijo el
    // organizador/admin.
    let precio = Number(body?.precio ?? 0);
    let eventoId: string | null = body?.eventoId ?? null;
    if (body?.estacionamientoId) {
      const estacionamiento = await this.estacionamientosService.getById(
        body.estacionamientoId,
      );
      precio = Number(estacionamiento.precio ?? 0);
      // Guardamos el evento del lote en el pago para poder resolver, desde
      // la billetera, a que estacionamiento real pertenece este lugar (y asi
      // generar un QR valido en vez de dejarlo afuera).
      eventoId = estacionamiento.evento_id ?? eventoId;
    }
    const rawNombre =
      typeof body?.nombre === 'string' && body.nombre.trim()
        ? body.nombre.trim().slice(0, 60)
        : id;
    const titulo = /^lugar\b/i.test(rawNombre)
      ? rawNombre
      : `Lugar ${rawNombre}`;
    return this.pagosService.iniciarPago(
      user,
      'estacionamiento',
      `lugar-${rawNombre}`,
      titulo,
      precio,
      eventoId,
    );
  }

  @Post('estacionamientos')
  @Roles('admin', 'organizer')
  async create(
    @CurrentUser() user: Usuario,
    @Body() dto: CreateEstacionamientoDto,
  ) {
    const estacionamiento = await this.estacionamientosService.create(
      user,
      dto,
    );
    return { estacionamiento };
  }

  @Patch('estacionamientos/:id')
  @Roles('admin', 'organizer')
  async update(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateEstacionamientoDto,
  ) {
    const estacionamiento = await this.estacionamientosService.update(
      user,
      id,
      dto,
    );
    return { estacionamiento };
  }

  @Delete('estacionamientos/:id')
  @Roles('admin', 'organizer')
  async remove(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const result = await this.estacionamientosService.remove(user, id);
    return result;
  }
}
