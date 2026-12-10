// =============================================================================
// ARCHIVO: backend/src/eventos/eventos.service.ts
// FUNCION: Reglas de negocio de eventos: validacion de fechas futuras y aforo,
// transiciones de estado (borrador -> publicado -> cancelado) y permisos.
// =============================================================================
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { EventosRepository } from './eventos.repository';
import { Usuario, EventoEstado } from '../common/domain.types';
import { canManageEvent, isAdmin } from '../common/helpers/roles.helper';

@Injectable()
export class EventosService {
  constructor(private readonly eventosRepository: EventosRepository) {}

  async list(user: Usuario, estado?: EventoEstado) {
    return this.eventosRepository.list({
      rol: user.rol,
      organizador_id: user.id,
      estado,
    });
  }

  async create(
    user: Usuario,
    dto: {
      nombre: string;
      descripcion?: string;
      lugar: string;
      direccion?: string;
      fecha_hora: string;
      entradas_disponibles?: number;
      aforo?: number;
      imagen_url?: string;
      precio?: number;
      tiene_catering?: boolean;
      tiene_estacionamiento?: boolean;
    },
  ) {
    const entradas = dto.entradas_disponibles ?? dto.aforo;
    if (entradas === undefined) {
      throw new BadRequestException('entradas_disponibles debe ser mayor a 0');
    }
    const fechaHora = new Date(dto.fecha_hora);
    if (fechaHora <= new Date()) {
      throw new BadRequestException('La fecha y hora deben ser futuras');
    }
    return this.eventosRepository.create({
      organizador_id: user.id,
      nombre: dto.nombre,
      descripcion: dto.descripcion ?? null,
      lugar: dto.lugar,
      direccion: dto.direccion ?? null,
      fecha_hora: fechaHora,
      entradas_disponibles: entradas,
      imagen_url: dto.imagen_url ?? null,
      precio: dto.precio ?? 0,
      // El organizador (y el admin) decide si el evento nace con catering/estacionamiento habilitado.
      tiene_catering:
        isAdmin(user) || user.rol === 'organizer'
          ? dto.tiene_catering
          : undefined,
      tiene_estacionamiento:
        isAdmin(user) || user.rol === 'organizer'
          ? dto.tiene_estacionamiento
          : undefined,
    });
  }

  async getById(user: Usuario, id: string) {
    const evento = await this.eventosRepository.findById(id);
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

  async update(
    user: Usuario,
    id: string,
    dto: {
      nombre?: string;
      descripcion?: string;
      lugar?: string;
      direccion?: string;
      fecha_hora?: string;
      entradas_disponibles?: number;
      aforo?: number;
      imagen_url?: string;
      ticket_imagen_url?: string;
      precio?: number;
      tiene_catering?: boolean;
      tiene_estacionamiento?: boolean;
    },
  ) {
    const evento = await this.eventosRepository.findById(id);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ForbiddenException('No autorizado');
    }

    const updates: Parameters<EventosRepository['update']>[1] = {};
    if (dto.nombre !== undefined) updates.nombre = dto.nombre;
    if (dto.descripcion !== undefined) updates.descripcion = dto.descripcion;
    if (dto.lugar !== undefined) updates.lugar = dto.lugar;
    if (dto.direccion !== undefined) updates.direccion = dto.direccion;
    if (dto.fecha_hora !== undefined) {
      updates.fecha_hora = new Date(dto.fecha_hora);
    }
    const entradas = dto.entradas_disponibles ?? dto.aforo;
    if (entradas !== undefined) updates.entradas_disponibles = entradas;
    if (dto.imagen_url !== undefined) updates.imagen_url = dto.imagen_url;
    if (dto.ticket_imagen_url !== undefined)
      updates.ticket_imagen_url = dto.ticket_imagen_url;
    if (dto.precio !== undefined) updates.precio = dto.precio;
    // El organizador (y el admin) puede habilitar/deshabilitar catering o estacionamiento del evento.
    if (isAdmin(user) || user.rol === 'organizer') {
      if (dto.tiene_catering !== undefined)
        updates.tiene_catering = dto.tiene_catering;
      if (dto.tiene_estacionamiento !== undefined) {
        updates.tiene_estacionamiento = dto.tiene_estacionamiento;
      }
    }

    return this.eventosRepository.update(id, updates);
  }

  async publicar(user: Usuario, id: string) {
    const evento = await this.getByIdForManagement(user, id);
    if (evento.estado !== 'borrador') {
      throw new BadRequestException(
        'Solo se puede publicar un evento en borrador',
      );
    }
    return this.eventosRepository.updateEstado(id, 'publicado');
  }

  async cancelar(user: Usuario, id: string) {
    const evento = await this.getByIdForManagement(user, id);
    if (evento.estado !== 'publicado') {
      throw new BadRequestException(
        'Solo se puede cancelar un evento publicado',
      );
    }
    return this.eventosRepository.updateEstado(id, 'cancelado');
  }

  async updateImagen(user: Usuario, id: string, imagenUrl: string) {
    await this.getByIdForManagement(user, id);
    return this.eventosRepository.update(id, { imagen_url: imagenUrl });
  }

  async updateTicketImagen(user: Usuario, id: string, imagenUrl: string) {
    await this.getByIdForManagement(user, id);
    return this.eventosRepository.update(id, { ticket_imagen_url: imagenUrl });
  }

  async remove(user: Usuario, id: string) {
    await this.getByIdForManagement(user, id);
    const entradas = await this.eventosRepository.countEntradas(id);
    if (entradas > 0) {
      throw new BadRequestException(
        'No se puede borrar: el evento tiene entradas emitidas',
      );
    }
    return this.eventosRepository.remove(id);
  }

  private async getByIdForManagement(user: Usuario, id: string) {
    const evento = await this.eventosRepository.findById(id);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ForbiddenException('No autorizado');
    }
    return evento;
  }
}
