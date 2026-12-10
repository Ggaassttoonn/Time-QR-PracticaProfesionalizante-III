// =============================================================================
// ARCHIVO: backend/src/qr/qr.controller.ts
// FUNCION: Controlador unificado de codigos QR (/api/qr/*).
// Permite generar, verificar y escanear/consumir QRs de entradas, catering
// y estacionamientos desde el lector del personal o la billetera.
// =============================================================================
import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { QrService } from './qr.service';
import { ScanQrDto } from './dto/scan-qr.dto';
import { GenerateQrDto } from './dto/generate-qr.dto';
import { EntradasService } from '../entradas/entradas.service';
import { EstacionamientosService } from '../estacionamientos/estacionamientos.service';
import { EstacionamientosRepository } from '../estacionamientos/estacionamientos.repository';
import { CateringService } from '../catering/catering.service';
import { CateringRepository } from '../catering/catering.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { QrLoginRepository } from '../qr-login/qr-login.repository';
import { PagosRepository } from '../pagos/pagos.repository';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';
import { canManageEvent, hasRole } from '../common/helpers/roles.helper';

@Controller('qr')
export class QrController {
  constructor(
    private readonly qrService: QrService,
    private readonly entradasService: EntradasService,
    private readonly estacionamientosService: EstacionamientosService,
    private readonly estacionamientosRepository: EstacionamientosRepository,
    private readonly cateringService: CateringService,
    private readonly cateringRepository: CateringRepository,
    private readonly eventosRepository: EventosRepository,
    private readonly qrLoginRepository: QrLoginRepository,
    private readonly pagosRepository: PagosRepository,
  ) {}

  /**
   * Resuelve el lote real (estacionamientos) asociado al pago de un lugar
   * individual, para poder sumar su ocupacion y mostrar su nombre/direccion.
   */
  private async resolverLoteDeLugar(eventoId: string | null) {
    if (!eventoId) return null;
    const lotes = await this.estacionamientosRepository.list({
      evento_id: eventoId,
    });
    return lotes[0] ?? null;
  }

  @Post('generar')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async generar(@Body() dto: GenerateQrDto) {
    const options = {
      width: dto.width,
      margin: dto.margin,
      dark: dto.dark,
      light: dto.light,
    };
    const [qrDataUrl, svg] = await Promise.all([
      this.qrService.generateDataUrl(dto.text, options),
      this.qrService.generateSvg(dto.text, options),
    ]);
    return {
      text: dto.text.trim(),
      qrDataUrl,
      svg,
    };
  }

  @Post('verificar')
  @HttpCode(200)
  async verificar(@Body() dto: ScanQrDto) {
    const parsed = this.qrService.parseQrCode(dto.code);

    if (parsed.type === 'entrada') {
      const entrada = await this.entradasService.findByToken(parsed.token);
      const vencida = new Date() > new Date(entrada.expires_at);
      const effectiveStatus =
        entrada.status === 'valida' && vencida ? 'expirada' : entrada.status;
      return {
        type: 'entrada' as const,
        valid: effectiveStatus === 'valida',
        status: effectiveStatus,
        entrada: { ...entrada, status: effectiveStatus },
      };
    }

    if (parsed.type === 'estacionamiento') {
      const estacionamiento = await this.estacionamientosService.getById(
        parsed.id,
      );
      const capacidad = Number(estacionamiento.capacidad);
      const ocupados = Number(estacionamiento.ocupados);
      const libres = Math.max(capacidad - ocupados, 0);
      return {
        type: 'estacionamiento' as const,
        valid: estacionamiento.estado === 'disponible' && libres > 0,
        estacionamiento,
        libres,
      };
    }

    if (parsed.type === 'estacionamiento-lugar') {
      const pago = await this.pagosRepository.findById(parsed.pagoId);
      if (
        !pago ||
        pago.concepto !== 'estacionamiento' ||
        !pago.referencia_id?.startsWith('lugar-')
      ) {
        throw new NotFoundException('Pago de lugar no encontrado');
      }
      const lote = await this.resolverLoteDeLugar(pago.evento_id);
      return {
        type: 'estacionamiento-lugar' as const,
        valid: pago.estado === 'aprobado' && !pago.usado_at,
        usado: Boolean(pago.usado_at),
        lugar: pago.referencia_id.replace(/^lugar-/, ''),
        estacionamiento: lote,
      };
    }

    if (parsed.type === 'estacionamiento-consumo') {
      const pago = await this.pagosRepository.findById(parsed.pagoId);
      if (
        !pago ||
        pago.concepto !== 'estacionamiento' ||
        !pago.referencia_id ||
        pago.referencia_id.startsWith('lugar-')
      ) {
        throw new NotFoundException('Pago de estacionamiento no encontrado');
      }
      const estacionamiento = await this.estacionamientosRepository.findById(
        pago.referencia_id,
      );
      if (!estacionamiento) {
        throw new NotFoundException('Estacionamiento no encontrado');
      }
      const capacidad = Number(estacionamiento.capacidad);
      const ocupados = Number(estacionamiento.ocupados);
      const libres = Math.max(capacidad - ocupados, 0);
      return {
        type: 'estacionamiento-consumo' as const,
        valid: pago.estado === 'aprobado' && !pago.usado_at,
        usado: Boolean(pago.usado_at),
        estacionamiento,
        libres,
      };
    }

    if (parsed.type === 'catering-consumo') {
      const pago = await this.pagosRepository.findById(parsed.pagoId);
      if (!pago || pago.concepto !== 'catering' || !pago.referencia_id) {
        throw new NotFoundException('Pago de catering no encontrado');
      }
      const catering = await this.cateringRepository.findById(
        pago.referencia_id,
      );
      if (!catering) {
        throw new NotFoundException('Catering no encontrado');
      }
      const evento = await this.eventosRepository.findById(catering.evento_id);
      return {
        type: 'catering-consumo' as const,
        valid: pago.estado === 'aprobado' && !pago.usado_at,
        usado: Boolean(pago.usado_at),
        catering,
        eventName: evento?.nombre ?? '',
      };
    }

    if (parsed.type === 'catering') {
      const catering = await this.cateringRepository.findById(parsed.id);
      if (!catering) {
        throw new NotFoundException('Catering no encontrado');
      }
      const evento = await this.eventosRepository.findById(catering.evento_id);
      const valid = Boolean(catering.activo && evento?.estado === 'publicado');
      return {
        type: 'catering' as const,
        valid,
        catering,
        eventName: evento?.nombre ?? '',
      };
    }

    const session = await this.qrLoginRepository.findById(parsed.id);
    if (!session || session.token !== parsed.token) {
      throw new NotFoundException('Sesion no encontrada');
    }
    return {
      type: 'qr-login' as const,
      valid: session.status === 'pending',
      id: session.id,
      status: session.status,
      expiresAt: session.expires_at.toISOString(),
    };
  }

  @Post('escanear')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'organizer', 'staff')
  async escanear(@CurrentUser() user: Usuario, @Body() dto: ScanQrDto) {
    const parsed = this.qrService.parseQrCode(dto.code);

    if (parsed.type === 'entrada') {
      const entrada = await this.entradasService.usar(user, parsed.token);
      return {
        type: 'entrada' as const,
        valid: entrada.status === 'usada',
        status: entrada.status,
        entrada,
      };
    }

    if (parsed.type === 'estacionamiento') {
      const result = await this.estacionamientosService.validarQr(
        user,
        parsed.id,
        dto.accion ?? 'ingreso',
      );
      return {
        type: 'estacionamiento' as const,
        valid: true,
        ...result,
      };
    }

    if (parsed.type === 'estacionamiento-lugar') {
      const pago = await this.pagosRepository.findById(parsed.pagoId);
      if (
        !pago ||
        pago.concepto !== 'estacionamiento' ||
        !pago.referencia_id?.startsWith('lugar-')
      ) {
        throw new NotFoundException('Pago de lugar no encontrado');
      }
      if (pago.estado !== 'aprobado') {
        throw new BadRequestException('Este lugar no tiene un pago aprobado');
      }
      if (pago.usado_at) {
        throw new ConflictException('Este lugar ya fue validado');
      }
      const lote = await this.resolverLoteDeLugar(pago.evento_id);
      // Mejor esfuerzo: si el lote existe, suma la ocupacion igual que el QR
      // general del lote. Si falla (ej: ya esta lleno), no bloquea la
      // validacion: el lugar ya estaba pagado, el conteo es solo informativo.
      let libres: number | null = null;
      if (lote) {
        try {
          const resultado = await this.estacionamientosService.validarQr(
            user,
            lote.id,
            'ingreso',
          );
          libres = resultado.libres;
        } catch {
          // ignorar: la validacion del lugar sigue adelante
        }
      }
      const actualizado = await this.pagosRepository.marcarUsado(pago.id);
      if (!actualizado) {
        throw new ConflictException('Este lugar ya fue validado');
      }
      return {
        type: 'estacionamiento-lugar' as const,
        valid: true,
        lugar: pago.referencia_id.replace(/^lugar-/, ''),
        estacionamiento: lote,
        libres,
      };
    }

    if (parsed.type === 'estacionamiento-consumo') {
      const pago = await this.pagosRepository.findById(parsed.pagoId);
      if (
        !pago ||
        pago.concepto !== 'estacionamiento' ||
        !pago.referencia_id ||
        pago.referencia_id.startsWith('lugar-')
      ) {
        throw new NotFoundException('Pago de estacionamiento no encontrado');
      }
      const estacionamiento = await this.estacionamientosRepository.findById(
        pago.referencia_id,
      );
      if (!estacionamiento) {
        throw new NotFoundException('Estacionamiento no encontrado');
      }
      if (!estacionamiento.evento_id) {
        throw new NotFoundException('Evento no encontrado');
      }
      const evento = await this.eventosRepository.findById(
        estacionamiento.evento_id,
      );
      if (!evento) {
        throw new NotFoundException('Evento no encontrado');
      }
      if (
        !hasRole(user, 'admin') &&
        !canManageEvent(user, evento.organizador_id)
      ) {
        throw new ForbiddenException('No autorizado');
      }
      if (pago.estado !== 'aprobado') {
        throw new BadRequestException(
          'Este estacionamiento no tiene un pago aprobado',
        );
      }
      if (pago.usado_at) {
        throw new ConflictException('Este QR ya fue validado');
      }
      const actualizado = await this.pagosRepository.marcarUsado(pago.id);
      if (!actualizado) {
        throw new ConflictException('Este QR ya fue validado');
      }
      const capacidad = Number(estacionamiento.capacidad);
      const ocupados = Number(estacionamiento.ocupados);
      return {
        type: 'estacionamiento-consumo' as const,
        valid: true,
        estacionamiento,
        libres: Math.max(capacidad - ocupados, 0),
      };
    }

    if (parsed.type === 'catering-consumo') {
      const pago = await this.pagosRepository.findById(parsed.pagoId);
      if (!pago || pago.concepto !== 'catering' || !pago.referencia_id) {
        throw new NotFoundException('Pago de catering no encontrado');
      }
      const catering = await this.cateringRepository.findById(
        pago.referencia_id,
      );
      if (!catering) {
        throw new NotFoundException('Catering no encontrado');
      }
      const evento = await this.eventosRepository.findById(catering.evento_id);
      if (!evento) {
        throw new NotFoundException('Evento no encontrado');
      }
      if (
        !hasRole(user, 'admin') &&
        !canManageEvent(user, evento.organizador_id)
      ) {
        throw new ForbiddenException('No autorizado');
      }
      if (pago.estado !== 'aprobado') {
        throw new BadRequestException(
          'Este catering no tiene un pago aprobado',
        );
      }
      if (pago.usado_at) {
        throw new ConflictException('Este QR ya fue validado');
      }
      const actualizado = await this.pagosRepository.marcarUsado(pago.id);
      if (!actualizado) {
        throw new ConflictException('Este QR ya fue validado');
      }
      return {
        type: 'catering-consumo' as const,
        valid: true,
        catering,
        eventName: evento.nombre,
      };
    }

    if (parsed.type === 'catering') {
      const result = await this.cateringService.validarQr(user, parsed.id);
      return {
        type: 'catering' as const,
        ...result,
      };
    }

    throw new BadRequestException(
      'Las sesiones de login QR se aprueban en /api/qr-login/:id/approve',
    );
  }
}
