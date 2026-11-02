import { Injectable, Inject } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';

export type TokenRecuperacion = {
  id: string;
  usuario_id: string;
  token: string;
  usado: boolean;
  expires_at: Date;
  created_at: Date;
};

@Injectable()
export class PasswordResetRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(
    usuarioId: string,
    token: string,
    expiresAt: Date,
  ): Promise<TokenRecuperacion> {
    const rows = await this.query<TokenRecuperacion>(
      `INSERT INTO tokens_recuperacion (usuario_id, token, expires_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [usuarioId, token, expiresAt],
    );
    return rows[0];
  }

  async findByToken(token: string): Promise<TokenRecuperacion | null> {
    const rows = await this.query<TokenRecuperacion>(
      'SELECT * FROM tokens_recuperacion WHERE token = $1',
      [token],
    );
    return rows[0] ?? null;
  }

  async markUsed(token: string): Promise<TokenRecuperacion | null> {
    const rows = await this.query<TokenRecuperacion>(
      'UPDATE tokens_recuperacion SET usado = true WHERE token = $1 RETURNING *',
      [token],
    );
    return rows[0] ?? null;
  }

  async invalidateForUser(usuarioId: string): Promise<void> {
    await this.query(
      'UPDATE tokens_recuperacion SET usado = true WHERE usuario_id = $1 AND usado = false',
      [usuarioId],
    );
  }
}
