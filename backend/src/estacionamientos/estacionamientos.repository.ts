import { Injectable, Inject, OnModuleInit, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Pool, QueryResultRow } from 'pg';
import { In, Repository } from 'typeorm';
import {
  Estacionamiento,
  EstacionamientoEstado,
  EstacionamientoZona,
} from '../common/domain.types';

export type EstacionamientoListFilters = {
  estado?: EstacionamientoEstado;
  search?: string;
  evento_id?: string;
};

@Injectable()
export class EstacionamientosRepository implements OnModuleInit {
  constructor(
    @Inject('DATABASE_POOL') private readonly pool: Pool,
    @Optional()
    @InjectRepository(Estacionamiento)
    private readonly ormRepo?: Repository<Estacionamiento>,
  ) {}

  async onModuleInit() {
    try {
      await this.pool.query(
        'ALTER TABLE estacionamientos ADD COLUMN IF NOT EXISTS zonas JSONB',
      );
    } catch {
      // Ignorar en entornos de test (FakePool) o si la columna ya existe
    }
  }

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(data: {
    evento_id: string;
    nombre: string;
    lugar: string;
    capacidad: number;
    ocupados?: number;
    precio?: number;
    estado?: EstacionamientoEstado;
    zonas?: EstacionamientoZona[];
  }): Promise<Estacionamiento> {
    if (data.zonas !== undefined) {
      const rows = await this.query<Estacionamiento>(
        `INSERT INTO estacionamientos (evento_id, nombre, lugar, capacidad, ocupados, precio, estado, zonas)
         VALUES ($1, $2, $3, $4, COALESCE($5, 0), COALESCE($6, 0), COALESCE($7::estacionamiento_estado, 'disponible'), $8::jsonb)
         RETURNING *`,
        [
          data.evento_id,
          data.nombre,
          data.lugar,
          data.capacidad,
          data.ocupados ?? null,
          data.precio ?? null,
          data.estado ?? null,
          JSON.stringify(data.zonas),
        ],
      );
      return rows[0];
    }
    const rows = await this.query<Estacionamiento>(
      `INSERT INTO estacionamientos (evento_id, nombre, lugar, capacidad, ocupados, precio, estado)
       VALUES ($1, $2, $3, $4, COALESCE($5, 0), COALESCE($6, 0), COALESCE($7::estacionamiento_estado, 'disponible'))
       RETURNING *`,
      [
        data.evento_id,
        data.nombre,
        data.lugar,
        data.capacidad,
        data.ocupados ?? null,
        data.precio ?? null,
        data.estado ?? null,
      ],
    );
    return rows[0];
  }

  async findById(id: string): Promise<Estacionamiento | null> {
    if (this.ormRepo) {
      return this.ormRepo.findOne({ where: { id }, relations: ['evento'] });
    }
    const rows = await this.query<Estacionamiento>(
      'SELECT * FROM estacionamientos WHERE id = $1',
      [id],
    );
    return rows[0] ? Estacionamiento.fromRow(rows[0]) : null;
  }

  async findByIds(ids: string[]): Promise<Estacionamiento[]> {
    if (ids.length === 0) return [];
    if (this.ormRepo) {
      return this.ormRepo.find({ where: { id: In(ids) } });
    }
    const rows = await this.query<Estacionamiento>(
      'SELECT * FROM estacionamientos WHERE id = ANY($1::uuid[])',
      [ids],
    );
    return rows.map((r) => Estacionamiento.fromRow(r));
  }

  async findByEventoIds(eventoIds: string[]): Promise<Estacionamiento[]> {
    if (eventoIds.length === 0) return [];
    if (this.ormRepo) {
      return this.ormRepo.find({ where: { evento_id: In(eventoIds) } });
    }
    const rows = await this.query<Estacionamiento>(
      'SELECT * FROM estacionamientos WHERE evento_id = ANY($1::uuid[])',
      [eventoIds],
    );
    return rows.map((r) => Estacionamiento.fromRow(r));
  }

  async list(
    filters: EstacionamientoListFilters = {},
  ): Promise<Estacionamiento[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filters.estado) {
      values.push(filters.estado);
      conditions.push(`estacionamientos.estado = $${values.length}`);
    }
    if (filters.evento_id) {
      values.push(filters.evento_id);
      conditions.push(`estacionamientos.evento_id = $${values.length}`);
    }
    if (filters.search) {
      values.push(`%${filters.search}%`);
      conditions.push(
        `(estacionamientos.nombre ILIKE $${values.length} OR estacionamientos.lugar ILIKE $${values.length})`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await this.query<Estacionamiento>(
      `SELECT * FROM estacionamientos
       ${whereClause}
       ORDER BY nombre ASC`,
      values,
    );
    return rows;
  }

  async update(
    id: string,
    data: {
      evento_id?: string;
      nombre?: string;
      lugar?: string;
      capacidad?: number;
      ocupados?: number;
      precio?: number;
      estado?: EstacionamientoEstado;
      zonas?: EstacionamientoZona[];
    },
  ): Promise<Estacionamiento> {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (data.evento_id !== undefined) {
      values.push(data.evento_id);
      sets.push(`evento_id = $${values.length}`);
    }
    if (data.nombre !== undefined) {
      values.push(data.nombre);
      sets.push(`nombre = $${values.length}`);
    }
    if (data.lugar !== undefined) {
      values.push(data.lugar);
      sets.push(`lugar = $${values.length}`);
    }
    if (data.capacidad !== undefined) {
      values.push(data.capacidad);
      sets.push(`capacidad = $${values.length}`);
    }
    if (data.ocupados !== undefined) {
      values.push(data.ocupados);
      sets.push(`ocupados = $${values.length}`);
    }
    if (data.precio !== undefined) {
      values.push(data.precio);
      sets.push(`precio = $${values.length}`);
    }
    if (data.estado !== undefined) {
      values.push(data.estado);
      sets.push(`estado = $${values.length}`);
    }
    if (data.zonas !== undefined) {
      values.push(JSON.stringify(data.zonas));
      sets.push(`zonas = $${values.length}::jsonb`);
    }

    // Sin campos que actualizar no se arma un SET vacio (SQL invalido).
    if (sets.length === 0) {
      const actual = await this.findById(id);
      if (!actual) {
        throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
      }
      return actual;
    }

    values.push(id);
    const rows = await this.query<Estacionamiento>(
      `UPDATE estacionamientos SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values,
    );
    if (rows.length === 0) {
      throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
    }
    return rows[0];
  }

  async remove(id: string): Promise<void> {
    const rows = await this.query<{ id: string }>(
      'DELETE FROM estacionamientos WHERE id = $1 RETURNING id',
      [id],
    );
    if (rows.length === 0) {
      throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
    }
  }
}
