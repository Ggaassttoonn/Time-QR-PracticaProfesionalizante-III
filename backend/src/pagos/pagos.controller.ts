// =============================================================================
// ARCHIVO: backend/src/pagos/pagos.controller.ts
// FUNCION: Controlador de pagos e integracion con Mercado Pago (/api/pagos/*).
// Crea intenciones de pago, procesa tarjetas, gestiona tarjetas guardadas,
// cancelaciones y recibe notificaciones asincronas (webhook de Mercado Pago).
// =============================================================================
import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  PagosService,
  ProcesarTarjetaBody,
  WebhookBody,
} from './pagos.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';

@Controller()
export class PagosController {
  constructor(private readonly pagosService: PagosService) {}

  @Post('eventos/:id/pagos')
  @UseGuards(JwtAuthGuard)
  async iniciar(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) eventoId: string,
  ) {
    return this.pagosService.iniciar(user, eventoId);
  }

  @Get('pagos/tarjetas')
  @UseGuards(JwtAuthGuard)
  async listarTarjetas(@CurrentUser() user: Usuario) {
    return this.pagosService.listarTarjetas(user);
  }

  @Delete('pagos/tarjetas/:cardId')
  @UseGuards(JwtAuthGuard)
  async eliminarTarjeta(
    @CurrentUser() user: Usuario,
    @Param('cardId') cardId: string,
  ) {
    return this.pagosService.eliminarTarjeta(user, cardId);
  }

  @Get('pagos/:id')
  @UseGuards(JwtAuthGuard)
  async obtenerEstado(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.pagosService.obtenerEstado(user, id);
  }

  @Post('pagos/:id/procesar')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async procesarTarjeta(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() body: ProcesarTarjetaBody,
  ) {
    return this.pagosService.procesarTarjeta(user, id, body);
  }

  @Post('pagos/:id/checkout-cuenta')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async checkoutDineroEnCuenta(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.pagosService.checkoutDineroEnCuenta(user, id);
  }

  @Post('entrada/:token/cancelar')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async cancelarEntrada(
    @CurrentUser() user: Usuario,
    @Param('token', new ParseUUIDPipe({ version: '4' })) token: string,
  ) {
    return this.pagosService.cancelarEntrada(user, token);
  }

  @Post('pagos/:id/cancelar')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async cancelarPago(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.pagosService.cancelarPago(user, id);
  }

  @Post('pagos/webhook')
  @HttpCode(200)
  async webhook(
    @Body() body: WebhookBody,
    @Headers() headers: Record<string, string>,
    @Query() query: Record<string, string>,
  ) {
    return this.pagosService.webhook(body, headers, query);
  }
}
