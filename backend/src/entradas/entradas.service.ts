// =============================================================================
// ARCHIVO: backend/src/entradas/entradas.service.ts
// FUNCION: Reglas de negocio de entradas digitales: emision respetando aforo
// y estado del evento, consulta publica por token, uso idempotente y expiracion.
// =============================================================================
import {
  Injectable,
  Optional,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { EntradasRepository } from './entradas.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { QrService } from '../qr/qr.service';
import { Usuario, EntradaStatus } from '../common/domain.types';
import {
  canManageEvent,
  hasRole,
  isAdmin,
} from '../common/helpers/roles.helper';

@Injectable()
export class EntradasService {
  constructor(
    private readonly entradasRepository: EntradasRepository,
    private readonly eventosRepository: EventosRepository,
    @Optional() private readonly qrService: QrService = new QrService(),
  ) {}

  async create(user: Usuario, eventoId: string) {
    const evento = await this.eventosRepository.findById(eventoId);
    if (
      evento &&
      !(typeof evento.esGratuito === 'function'
        ? evento.esGratuito()
        : !(Number(evento.precio) > 0)) &&
      !canManageEvent(user, evento.organizador_id)
    ) {
      throw new ForbiddenException(
        'Este evento requiere pago; inicia el pago en /eventos/:id/pagos',
      );
    }
    try {
      return await this.entradasRepository.create(eventoId, user.id);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'AFORO_COMPLETO') {
          throw new ConflictException('El evento alcanzo el aforo');
        }
        if (error.message === 'EVENTO_NO_PUBLICADO') {
          throw new ForbiddenException('El evento no esta publicado');
        }
        if (error.message === 'EVENTO_NO_ENCONTRADO') {
          throw new NotFoundException('Evento no encontrado');
        }
      }
      // Violacion del CHECK de aforo (p. ej. dos compras simultaneas por el
      // ultimo lugar): responder 409 en vez de un 500 generico.
      if (
        typeof error === 'object' &&
        error !== null &&
        (error as { code?: string }).code === '23514'
      ) {
        throw new ConflictException('El evento alcanzo el aforo');
      }
      throw error;
    }
  }

  async list(user: Usuario, eventoId?: string, status?: EntradaStatus) {
    if (eventoId) {
      const evento = await this.eventosRepository.findById(eventoId);
      if (!evento) {
        throw new NotFoundException('Evento no encontrado');
      }
      if (!canManageEvent(user, evento.organizador_id)) {
        throw new ForbiddenException('No autorizado');
      }
    }

    // Sin filtro de evento, el admin ve todo y el organizer solo las
    // entradas de sus propios eventos (nunca las de otros organizadores).
    const entradas = await this.entradasRepository.list({
      evento_id: eventoId,
      status,
      organizador_id: isAdmin(user) ? undefined : user.id,
    });

    const stats = eventoId
      ? await this.entradasRepository.countByEvento(eventoId)
      : null;
    return { entradas, stats };
  }

  async findByToken(token: string) {
    const entrada = await this.entradasRepository.findByToken(token);
    if (!entrada) {
      throw new NotFoundException('Entrada no encontrada');
    }
    const evento = await this.eventosRepository.findById(entrada.evento_id);
    return {
      ...entrada,
      eventName: evento?.nombre ?? '',
      eventLugar: evento?.lugar ?? '',
      eventDireccion: evento?.direccion ?? '',
    };
  }

  async usar(user: Usuario, token: string) {
    if (!hasRole(user, 'admin', 'organizer', 'staff')) {
      throw new ForbiddenException('No autorizado');
    }
    const entrada = await this.entradasRepository.findByToken(token);
    if (!entrada) {
      throw new NotFoundException('Entrada no encontrada');
    }
    const evento = await this.eventosRepository.findById(entrada.evento_id);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    const puedeValidar = user.puedeValidarEntradas(evento.organizador_id);
    if (!puedeValidar) {
      throw new ForbiddenException('No autorizado');
    }
    if (evento.estaCancelado()) {
      throw new ConflictException('El evento esta cancelado');
    }
    const { entrada: actualizada } = await this.entradasRepository.marcarUsada(
      entrada.id,
      user.id,
    );
    return {
      ...actualizada,
      eventName: evento.nombre,
      eventLugar: evento.lugar ?? '',
      eventDireccion: evento.direccion ?? '',
    };
  }

  async expirar(user: Usuario, token: string) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const entrada = await this.entradasRepository.findByToken(token);
    if (!entrada) {
      throw new NotFoundException('Entrada no encontrada');
    }
    const evento = await this.eventosRepository.findById(entrada.evento_id);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ForbiddenException('No autorizado');
    }
    const { entrada: actualizada, yaEstabaUsada } =
      await this.entradasRepository.expirar(entrada.id, user.id);
    if (yaEstabaUsada) {
      throw new ConflictException('La entrada ya fue usada');
    }
    return {
      ...actualizada,
      eventName: evento.nombre,
      eventLugar: evento.lugar ?? '',
      eventDireccion: evento.direccion ?? '',
    };
  }

  async generarQr(token: string, origin: string) {
    const entrada = await this.findByToken(token);
    const url = this.qrService.buildEntradaUrl(origin, entrada.token);
    const [qrDataUrl, svg] = await Promise.all([
      this.qrService.generateDataUrl(url),
      this.qrService.generateSvg(url),
    ]);
    return {
      entrada,
      token: entrada.token,
      status: entrada.status,
      eventName: entrada.eventName,
      url,
      qrDataUrl,
      svg,
    };
  }

  async generarQrBuffer(token: string, origin: string): Promise<Buffer> {
    const entrada = await this.findByToken(token);
    const url = this.qrService.buildEntradaUrl(origin, entrada.token);
    return this.qrService.generatePngBuffer(url);
  }
}
