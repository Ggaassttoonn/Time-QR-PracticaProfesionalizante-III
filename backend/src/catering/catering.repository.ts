import { Injectable, Inject, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Pool, QueryResultRow } from 'pg';
import { In, Repository } from 'typeorm';
import { Catering, Rol } from '../common/domain.types';

@Injectable()
export class CateringRepository {
  constructor(
    @Inject('DATABASE_POOL') private readonly pool: Pool,
    @Optional()
    @InjectRepository(Catering)
    private readonly ormRepo?: Repository<Catering>,
  ) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(
    evento_id: string,
    data: {
      categoria: string;
      nombre: string;
      descripcion?: string | null;
      precio: number;
      activo?: boolean;
      imagen_url?: string | null;
    },
  ): Promise<Catering> {
    const rows = await this.query<Catering>(
      `INSERT INTO catering (evento_id, categoria, nombre, descripcion, precio, activo, imagen_url)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6, true), $7)
       RETURNING *`,
      [
        evento_id,
        data.categoria,
        data.nombre,
        data.descripcion ?? null,
        data.precio,
        data.activo ?? null,
        data.imagen_url ?? null,
      ],
    );
    return rows[0];
  }

  async findById(id: string): Promise<Catering | null> {
    if (this.ormRepo) {
      return this.ormRepo.findOne({ where: { id }, relations: ['evento'] });
    }
    const rows = await this.query<Catering>(
      'SELECT * FROM catering WHERE id = $1',
      [id],
    );
    return rows[0] ? Catering.fromRow(rows[0]) : null;
  }

  async findByIds(ids: string[]): Promise<Catering[]> {
    if (ids.length === 0) return [];
    if (this.ormRepo) {
      return this.ormRepo.find({ where: { id: In(ids) } });
    }
    const rows = await this.query<Catering>(
      'SELECT * FROM catering WHERE id = ANY($1::uuid[])',
      [ids],
    );
    return rows.map((r) => Catering.fromRow(r));
  }

  async listByEvento(
    evento_id: string,
    includeInactive = false,
  ): Promise<Catering[]> {
    const rows = await this.query<Catering>(
      `SELECT * FROM catering
       WHERE evento_id = $1 ${includeInactive ? '' : 'AND activo = true'}
       ORDER BY categoria ASC, nombre ASC`,
      [evento_id],
    );
    return rows;
  }

  async list(
    filters: {
      evento_id?: string;
      categoria?: string;
      rol?: Rol;
      organizador_id?: string;
    } = {},
  ): Promise<Catering[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filters.evento_id) {
      values.push(filters.evento_id);
      conditions.push(`catering.evento_id = $${values.length}`);
    }
    if (filters.categoria) {
      values.push(filters.categoria);
      conditions.push(`catering.categoria = $${values.length}`);
    }

    // Solo el admin ve todo; el resto ve lo publicado y activo.
    if (filters.rol === 'participant' || filters.rol === 'staff') {
      values.push('publicado');
      conditions.push(`eventos.estado = $${values.length}`);
      conditions.push('catering.activo = true');
    } else if (filters.rol === 'organizer' && filters.organizador_id) {
      values.push('publicado');
      conditions.push(
        `(eventos.estado = $${values.length} OR eventos.organizador_id = $${values.length + 1})`,
      );
      values.push(filters.organizador_id);
      conditions.push(
        `(catering.activo = true OR eventos.organizador_id = $${values.length})`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await this.query<Catering>(
      `SELECT catering.* FROM catering
       JOIN eventos ON eventos.id = catering.evento_id
       ${whereClause}
       ORDER BY catering.created_at DESC`,
      values,
    );
    return rows;
  }

  async update(
    id: string,
    data: {
      categoria?: string;
      nombre?: string;
      descripcion?: string | null;
      precio?: number;
      activo?: boolean;
      imagen_url?: string | null;
    },
  ): Promise<Catering> {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (data.categoria !== undefined) {
      values.push(data.categoria);
      sets.push(`categoria = $${values.length}`);
    }
    if (data.nombre !== undefined) {
      values.push(data.nombre);
      sets.push(`nombre = $${values.length}`);
    }
    if (data.descripcion !== undefined) {
      values.push(data.descripcion);
      sets.push(`descripcion = $${values.length}`);
    }
    if (data.precio !== undefined) {
      values.push(data.precio);
      sets.push(`precio = $${values.length}`);
    }
    if (data.activo !== undefined) {
      values.push(data.activo);
      sets.push(`activo = $${values.length}`);
    }
    if (data.imagen_url !== undefined) {
      values.push(data.imagen_url);
      sets.push(`imagen_url = $${values.length}`);
    }

    // Sin campos que actualizar no se arma un SET vacio (SQL invalido).
    if (sets.length === 0) {
      const actual = await this.findById(id);
      if (!actual) {
        throw new Error('CATERING_NO_ENCONTRADO');
      }
      return actual;
    }

    values.push(id);
    const rows = await this.query<Catering>(
      `UPDATE catering SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values,
    );
    if (rows.length === 0) {
      throw new Error('CATERING_NO_ENCONTRADO');
    }
    return rows[0];
  }

  async remove(id: string): Promise<void> {
    const rows = await this.query<{ id: string }>(
      'DELETE FROM catering WHERE id = $1 RETURNING id',
      [id],
    );
    if (rows.length === 0) {
      throw new Error('CATERING_NO_ENCONTRADO');
    }
  }
}
