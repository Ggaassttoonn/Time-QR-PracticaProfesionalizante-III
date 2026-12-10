// =============================================================================
// ARCHIVO: backend/src/eventos/eventos.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "eventos".
// Ejecuta altas, ediciones, cambios de estado, borrado seguro y listados por rol.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Evento, EventoEstado, Rol } from '../common/domain.types';
import { EntradaEntity, EventoEntity } from '../database/entities';
import { primeraFila } from '../database/raw-rows';

export type CreateEventoInput = {
  organizador_id: string;
  nombre: string;
  descripcion?: string | null;
  lugar: string;
  direccion?: string | null;
  fecha_hora: Date;
  entradas_disponibles: number;
  aforo?: number;
  imagen_url?: string | null;
  ticket_imagen_url?: string | null;
  precio?: number;
  tiene_catering?: boolean;
  tiene_estacionamiento?: boolean;
};

export type UpdateEventoInput = Partial<
  Omit<CreateEventoInput, 'organizador_id'>
>;

/** `aforo` es un alias de entradas_disponibles que expone la API. */
function conAforo(evento: EventoEntity): Evento {
  return Object.assign(evento, { aforo: evento.entradas_disponibles });
}

@Injectable()
export class EventosRepository {
  constructor(
    @InjectRepository(EventoEntity)
    private readonly repo: Repository<EventoEntity>,
  ) {}

  async create(input: CreateEventoInput): Promise<Evento> {
    const evento = this.repo.create({
      organizador_id: input.organizador_id,
      nombre: input.nombre,
      descripcion: input.descripcion ?? null,
      lugar: input.lugar,
      direccion: input.direccion ?? null,
      fecha_hora: input.fecha_hora,
      entradas_disponibles: input.entradas_disponibles ?? input.aforo ?? 0,
      imagen_url: input.imagen_url ?? null,
      ticket_imagen_url: input.ticket_imagen_url ?? null,
      precio: input.precio ?? 0,
      tiene_catering: input.tiene_catering ?? false,
      tiene_estacionamiento: input.tiene_estacionamiento ?? false,
    });
    return conAforo(await this.repo.save(evento));
  }

  async findById(id: string): Promise<Evento | null> {
    const evento = await this.repo.findOne({ where: { id } });
    return evento ? conAforo(evento) : null;
  }

  async list(
    filters: {
      organizador_id?: string;
      rol?: Rol;
      estado?: EventoEstado;
    } = {},
  ): Promise<Evento[]> {
    const qb = this.repo.createQueryBuilder('e').orderBy('e.fecha_hora', 'ASC');

    if (filters.estado) {
      qb.andWhere('e.estado = :estado', { estado: filters.estado });
    }

    if (filters.rol === 'participant' || filters.rol === 'staff') {
      qb.andWhere('e.estado = :publicado', { publicado: 'publicado' });
    } else if (filters.rol === 'organizer' && filters.organizador_id) {
      qb.andWhere(
        '(e.estado = :publicado OR e.organizador_id = :organizadorId)',
        { publicado: 'publicado', organizadorId: filters.organizador_id },
      );
    }

    const eventos = await qb.getMany();
    return eventos.map(conAforo);
  }

  async update(id: string, input: UpdateEventoInput): Promise<Evento | null> {
    const cambios: Partial<EventoEntity> = {};
    if (input.nombre !== undefined) cambios.nombre = input.nombre;
    if (input.descripcion !== undefined)
      cambios.descripcion = input.descripcion;
    if (input.lugar !== undefined) cambios.lugar = input.lugar;
    if (input.direccion !== undefined) cambios.direccion = input.direccion;
    if (input.fecha_hora !== undefined) cambios.fecha_hora = input.fecha_hora;
    const entradas = input.entradas_disponibles ?? input.aforo;
    if (entradas !== undefined) cambios.entradas_disponibles = entradas;
    if (input.imagen_url !== undefined) cambios.imagen_url = input.imagen_url;
    if (input.ticket_imagen_url !== undefined)
      cambios.ticket_imagen_url = input.ticket_imagen_url;
    if (input.precio !== undefined) cambios.precio = input.precio;
    if (input.tiene_catering !== undefined)
      cambios.tiene_catering = input.tiene_catering;
    if (input.tiene_estacionamiento !== undefined)
      cambios.tiene_estacionamiento = input.tiene_estacionamiento;

    if (Object.keys(cambios).length === 0) return this.findById(id);

    const resultado = await this.repo
      .createQueryBuilder()
      .update(EventoEntity)
      .set(cambios)
      .where('id = :id', { id })
      .returning('*')
      .execute();
    const fila = primeraFila<EventoEntity>(resultado);
    return fila ? conAforo(fila) : null;
  }

  async updateEstado(id: string, estado: EventoEstado): Promise<Evento | null> {
    const resultado = await this.repo
      .createQueryBuilder()
      .update(EventoEntity)
      .set({ estado })
      .where('id = :id', { id })
      .returning('*')
      .execute();
    const fila = primeraFila<EventoEntity>(resultado);
    return fila ? conAforo(fila) : null;
  }

  async remove(id: string): Promise<Evento | null> {
    const resultado = await this.repo
      .createQueryBuilder()
      .delete()
      .from(EventoEntity)
      .where('id = :id', { id })
      .returning('*')
      .execute();
    const fila = primeraFila<EventoEntity>(resultado);
    return fila ? conAforo(fila) : null;
  }

  /** Total de eventos y los publicados que aun no vencieron (metricas globales). */
  async conteoGlobal(): Promise<{ total: number; activos: number }> {
    const fila = await this.repo
      .createQueryBuilder('e')
      .select('COUNT(*)::int', 'total')
      .addSelect(
        "COUNT(*) FILTER (WHERE e.estado = 'publicado' AND e.fecha_hora >= NOW())::int",
        'activos',
      )
      .getRawOne<{ total: number; activos: number }>();
    return fila as { total: number; activos: number };
  }

  async countEntradas(eventoId: string): Promise<number> {
    return this.repo.manager.getRepository(EntradaEntity).count({
      where: { evento_id: eventoId },
    });
  }
}
