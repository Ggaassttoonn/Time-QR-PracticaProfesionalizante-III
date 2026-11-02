import { Injectable, Inject } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';
import { Evento, EventoEstado, Rol } from '../common/domain.types';

export type CreateEventoInput = {
  organizador_id: string;
  nombre: string;
  descripcion?: string | null;
  lugar: string;
  fecha_hora: Date;
  aforo: number;
  imagen_url?: string | null;
  ticket_imagen_url?: string | null;
  precio?: number;
};

export type UpdateEventoInput = Partial<
  Omit<CreateEventoInput, 'organizador_id'>
>;

@Injectable()
export class EventosRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(input: CreateEventoInput): Promise<Evento> {
    const rows = await this.query<Evento>(
      `INSERT INTO eventos (organizador_id, nombre, descripcion, lugar, fecha_hora, aforo, imagen_url, ticket_imagen_url, precio)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        input.organizador_id,
        input.nombre,
        input.descripcion ?? null,
        input.lugar,
        input.fecha_hora,
        input.aforo,
        input.imagen_url ?? null,
        input.ticket_imagen_url ?? null,
        input.precio ?? 0,
      ],
    );
    return rows[0];
  }

  async findById(id: string): Promise<Evento | null> {
    const rows = await this.query<Evento>(
      'SELECT * FROM eventos WHERE id = $1',
      [id],
    );
    return rows[0] ?? null;
  }

  async list(
    filters: {
      organizador_id?: string;
      rol?: Rol;
      estado?: EventoEstado;
    } = {},
  ): Promise<Evento[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filters.estado) {
      values.push(filters.estado);
      conditions.push(`estado = $${values.length}`);
    }

    if (filters.rol === 'participant' || filters.rol === 'staff') {
      values.push('publicado');
      conditions.push(`estado = $${values.length}`);
    } else if (filters.rol === 'organizer' && filters.organizador_id) {
      values.push('publicado');
      values.push(filters.organizador_id);
      conditions.push(
        `(estado = $${values.length - 1} OR organizador_id = $${values.length})`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await this.query<Evento>(
      `SELECT * FROM eventos ${whereClause} ORDER BY fecha_hora ASC`,
      values,
    );
    return rows;
  }

  async update(id: string, input: UpdateEventoInput): Promise<Evento | null> {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (input.nombre !== undefined) {
      values.push(input.nombre);
      sets.push(`nombre = $${values.length}`);
    }
    if (input.descripcion !== undefined) {
      values.push(input.descripcion);
      sets.push(`descripcion = $${values.length}`);
    }
    if (input.lugar !== undefined) {
      values.push(input.lugar);
      sets.push(`lugar = $${values.length}`);
    }
    if (input.fecha_hora !== undefined) {
      values.push(input.fecha_hora);
      sets.push(`fecha_hora = $${values.length}`);
    }
    if (input.aforo !== undefined) {
      values.push(input.aforo);
      sets.push(`aforo = $${values.length}`);
    }
    if (input.imagen_url !== undefined) {
      values.push(input.imagen_url);
      sets.push(`imagen_url = $${values.length}`);
    }
    if (input.ticket_imagen_url !== undefined) {
      values.push(input.ticket_imagen_url);
      sets.push(`ticket_imagen_url = $${values.length}`);
    }
    if (input.precio !== undefined) {
      values.push(input.precio);
      sets.push(`precio = $${values.length}`);
    }

    if (sets.length === 0) return this.findById(id);

    values.push(id);
    const rows = await this.query<Evento>(
      `UPDATE eventos SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values,
    );
    return rows[0] ?? null;
  }

  async updateEstado(id: string, estado: EventoEstado): Promise<Evento | null> {
    const rows = await this.query<Evento>(
      'UPDATE eventos SET estado = $1 WHERE id = $2 RETURNING *',
      [estado, id],
    );
    return rows[0] ?? null;
  }

  async remove(id: string): Promise<Evento | null> {
    const rows = await this.query<Evento>(
      'DELETE FROM eventos WHERE id = $1 RETURNING *',
      [id],
    );
    return rows[0] ?? null;
  }

  async countEntradas(eventoId: string): Promise<number> {
    const rows = await this.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM entradas WHERE evento_id = $1',
      [eventoId],
    );
    return Number(rows[0]?.count ?? 0);
  }
}
