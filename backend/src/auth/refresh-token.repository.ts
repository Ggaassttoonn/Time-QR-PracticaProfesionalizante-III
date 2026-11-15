import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';

export type RefreshTokenRecord = {
  id: string;
  usuario_id: string;
  token_hash: string;
  revocado: boolean;
  expires_at: Date;
  created_at: Date;
};

@Injectable()
export class RefreshTokenRepository implements OnModuleInit {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS refresh_tokens (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
          token_hash TEXT NOT NULL UNIQUE,
          revocado BOOLEAN NOT NULL DEFAULT false,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_refresh_tokens_usuario_id ON refresh_tokens(usuario_id);
        CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);
      `);
    } catch {
      // Ignorar en entornos de test sin base de datos real
    }
  }

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(
    usuarioId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<RefreshTokenRecord> {
    const rows = await this.query<RefreshTokenRecord>(
      `INSERT INTO refresh_tokens (usuario_id, token_hash, expires_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [usuarioId, tokenHash, expiresAt],
    );
    return rows[0];
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const rows = await this.query<RefreshTokenRecord>(
      'SELECT * FROM refresh_tokens WHERE token_hash = $1',
      [tokenHash],
    );
    return rows[0] ?? null;
  }

  async revokeByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const rows = await this.query<RefreshTokenRecord>(
      'UPDATE refresh_tokens SET revocado = true WHERE token_hash = $1 RETURNING *',
      [tokenHash],
    );
    return rows[0] ?? null;
  }

  async revokeAllForUser(usuarioId: string): Promise<void> {
    await this.query(
      'UPDATE refresh_tokens SET revocado = true WHERE usuario_id = $1 AND revocado = false',
      [usuarioId],
    );
  }
}
