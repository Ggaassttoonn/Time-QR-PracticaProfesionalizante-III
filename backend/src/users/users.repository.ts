import { Injectable, Inject } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';
import { Rol, Usuario } from '../common/domain.types';
import { isUuid } from '../common/helpers/uuid.helper';

@Injectable()
export class UsersRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async findByEmail(email: string): Promise<Usuario | null> {
    const rows = await this.query<Usuario>(
      'SELECT * FROM usuarios WHERE email = $1 AND activo = true',
      [email.toLowerCase()],
    );
    return rows[0] ?? null;
  }

  async findByEmailIncludingInactive(email: string): Promise<Usuario | null> {
    const rows = await this.query<Usuario>(
      'SELECT * FROM usuarios WHERE email = $1',
      [email.toLowerCase()],
    );
    return rows[0] ?? null;
  }

  async findById(id: string): Promise<Usuario | null> {
    // id no UUID: no puede existir y PostgreSQL rechazaria el tipo.
    if (!isUuid(id)) return null;
    const rows = await this.query<Usuario>(
      'SELECT * FROM usuarios WHERE id = $1 AND activo = true',
      [id],
    );
    return rows[0] ?? null;
  }

  async create(
    email: string,
    passwordHash: string,
    nombre: string,
    rol: Rol = 'participant',
  ): Promise<Usuario> {
    const rows = await this.query<Usuario>(
      `INSERT INTO usuarios (email, password_hash, nombre, rol)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [email.toLowerCase(), passwordHash, nombre, rol],
    );
    return rows[0];
  }

  async list(filters: { rol?: Rol } = {}): Promise<Usuario[]> {
    const conditions: string[] = ['activo = true'];
    const values: unknown[] = [];

    if (filters.rol) {
      values.push(filters.rol);
      conditions.push(`rol = $${values.length}`);
    }

    const rows = await this.query<Usuario>(
      `SELECT * FROM usuarios WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`,
      values,
    );
    return rows;
  }

  async updateRol(id: string, rol: Rol): Promise<Usuario | null> {
    const rows = await this.query<Usuario>(
      'UPDATE usuarios SET rol = $1 WHERE id = $2 AND activo = true RETURNING *',
      [rol, id],
    );
    return rows[0] ?? null;
  }

  async updatePassword(
    id: string,
    passwordHash: string,
  ): Promise<Usuario | null> {
    const rows = await this.query<Usuario>(
      'UPDATE usuarios SET password_hash = $1 WHERE id = $2 AND activo = true RETURNING *',
      [passwordHash, id],
    );
    return rows[0] ?? null;
  }
}
