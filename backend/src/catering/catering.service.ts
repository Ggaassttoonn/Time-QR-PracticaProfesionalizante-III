import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CateringRepository } from './catering.repository';
import { CreateCateringDto } from './dto/create-catering.dto';
import { UpdateCateringDto } from './dto/update-catering.dto';
import { EventosRepository } from '../eventos/eventos.repository';
import { Usuario } from '../common/domain.types';
import { canManageEvent, hasRole } from '../common/helpers/roles.helper';

@Injectable()
export class CateringService {
  constructor(
    private readonly cateringRepository: CateringRepository,
    private readonly eventosRepository: EventosRepository,
  ) {}

  async listByEvento(user: Usuario, eventoId: string) {
    const evento = await this.getEventoVisible(user, eventoId);
    const soloActivos = !canManageEvent(user, evento.organizador_id);
    const catering = await this.cateringRepository.listByEvento(
      eventoId,
      !soloActivos,
    );
    return catering;
  }

  async list(user: Usuario, eventoId?: string, categoria?: string) {
    if (eventoId) {
      await this.getEventoVisible(user, eventoId);
    }
    const catering = await this.cateringRepository.list({
      evento_id: eventoId,
      categoria,
      rol: user.rol,
      organizador_id: user.id,
    });
    return catering;
  }

  async create(user: Usuario, eventoId: string, dto: CreateCateringDto) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    await this.getEventoParaGestion(user, eventoId);
    return this.cateringRepository.create(eventoId, {
      categoria: dto.categoria,
      nombre: dto.nombre,
      descripcion: dto.descripcion ?? null,
      precio: dto.precio,
      activo: dto.activo,
    });
  }

  async update(user: Usuario, id: string, dto: UpdateCateringDto) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const catering = await this.cateringRepository.findById(id);
    if (!catering) {
      throw new NotFoundException('Catering no encontrado');
    }
    await this.getEventoParaGestion(user, catering.evento_id);
    try {
      return await this.cateringRepository.update(id, {
        categoria: dto.categoria,
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        precio: dto.precio,
        activo: dto.activo,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'CATERING_NO_ENCONTRADO'
      ) {
        throw new NotFoundException('Catering no encontrado');
      }
      throw error;
    }
  }

  async remove(user: Usuario, id: string) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const catering = await this.cateringRepository.findById(id);
    if (!catering) {
      throw new NotFoundException('Catering no encontrado');
    }
    await this.getEventoParaGestion(user, catering.evento_id);
    try {
      await this.cateringRepository.remove(id);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'CATERING_NO_ENCONTRADO'
      ) {
        throw new NotFoundException('Catering no encontrado');
      }
      throw error;
    }
    return { id };
  }

  private async getEventoVisible(user: Usuario, eventoId: string) {
    const evento = await this.eventosRepository.findById(eventoId);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (
      evento.estado !== 'publicado' &&
      !canManageEvent(user, evento.organizador_id)
    ) {
      throw new ForbiddenException('No autorizado');
    }
    return evento;
  }

  private async getEventoParaGestion(user: Usuario, eventoId: string) {
    const evento = await this.eventosRepository.findById(eventoId);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ForbiddenException('No autorizado');
    }
    return evento;
  }
}
