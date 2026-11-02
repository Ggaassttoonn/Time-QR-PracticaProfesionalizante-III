import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { QrService } from './qr.service';
import { ScanQrDto } from './dto/scan-qr.dto';
import { GenerateQrDto } from './dto/generate-qr.dto';
import { EntradasService } from '../entradas/entradas.service';
import { EstacionamientosService } from '../estacionamientos/estacionamientos.service';
import { CateringService } from '../catering/catering.service';
import { CateringRepository } from '../catering/catering.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { QrLoginRepository } from '../qr-login/qr-login.repository';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';

@Controller('qr')
export class QrController {
  constructor(
    private readonly qrService: QrService,
    private readonly entradasService: EntradasService,
    private readonly estacionamientosService: EstacionamientosService,
    private readonly cateringService: CateringService,
    private readonly cateringRepository: CateringRepository,
    private readonly eventosRepository: EventosRepository,
    private readonly qrLoginRepository: QrLoginRepository,
  ) {}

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
