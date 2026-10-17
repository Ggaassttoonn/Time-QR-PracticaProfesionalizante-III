import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { EntradasRepository } from './entradas.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { Usuario, EntradaStatus } from '../common/domain.types';
import { canManageEvent, hasRole } from '../common/helpers/roles.helper';

@Injectable()
export class EntradasService {
  constructor(
    private readonly entradasRepository: EntradasRepository,
    private readonly eventosRepository: EventosRepository,
  ) {}

  async create(user: Usuario, eventoId: string) {
    if (user.rol === 'staff') {
      throw new ForbiddenException('No autorizado');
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

    const entradas = await this.entradasRepository.list({
      evento_id: eventoId,
      status,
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
    return { ...entrada, eventName: evento?.nombre ?? '' };
  }

  async usar(user: Usuario, token: string) {
    if (!hasRole(user, 'admin', 'organizer', 'staff')) {
      throw new ForbiddenException('No autorizado');
    }
    const entrada = await this.entradasRepository.findByToken(token);
    if (!entrada) {
      throw new NotFoundException('Entrada no encontrada');
    }
    const { entrada: actualizada } = await this.entradasRepository.marcarUsada(
      entrada.id,
      user.id,
    );
    const evento = await this.eventosRepository.findById(actualizada.evento_id);
    return { ...actualizada, eventName: evento?.nombre ?? '' };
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
    const actualizada = await this.entradasRepository.expirar(
      entrada.id,
      user.id,
    );
    return { ...actualizada, eventName: evento.nombre };
  }
}
