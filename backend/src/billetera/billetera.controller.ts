// =============================================================================
// ARCHIVO: backend/src/billetera/billetera.controller.ts
// FUNCION: Controlador de la billetera del usuario (/api/billetera).
// Reune en una sola respuesta las entradas, reservas de catering y lugares
// de estacionamiento pertenecientes al usuario autenticado.
// =============================================================================
import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { getPublicOrigin } from '../common/helpers/public-origin.helper';
import { BilleteraService } from './billetera.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';

@Controller('billetera')
@UseGuards(JwtAuthGuard)
export class BilleteraController {
  constructor(private readonly billeteraService: BilleteraService) {}

  @Get()
  async obtener(@CurrentUser() user: Usuario, @Req() req: Request) {
    const origin = getPublicOrigin(req);
    return this.billeteraService.obtener(user, origin);
  }
}
