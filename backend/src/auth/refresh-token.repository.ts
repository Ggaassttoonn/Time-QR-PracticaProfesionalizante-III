// =============================================================================
// ARCHIVO: backend/src/auth/refresh-token.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "refresh_tokens".
// Gestiona la creacion, rotacion y revocacion de tokens de refresco de sesion.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RefreshTokenEntity } from '../database/entities';
import { primeraFila } from '../database/raw-rows';

export type RefreshTokenRecord = {
  id: string;
  usuario_id: string;
  token_hash: string;
  revocado: boolean;
  expires_at: Date;
  created_at: Date;
};

@Injectable()
export class RefreshTokenRepository {
  constructor(
    @InjectRepository(RefreshTokenEntity)
    private readonly repo: Repository<RefreshTokenEntity>,
  ) {}

  async create(
    usuarioId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<RefreshTokenRecord> {
    const token = this.repo.create({
      usuario_id: usuarioId,
      token_hash: tokenHash,
      expires_at: expiresAt,
    });
    return this.repo.save(token);
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenEntity | null> {
    return this.repo.findOne({ where: { token_hash: tokenHash } });
  }

  async revokeByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const resultado = await this.repo
      .createQueryBuilder()
      .update(RefreshTokenEntity)
      .set({ revocado: true })
      .where('token_hash = :tokenHash', { tokenHash })
      .returning('*')
      .execute();
    return primeraFila<RefreshTokenRecord>(resultado);
  }

  async revokeAllForUser(usuarioId: string): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(RefreshTokenEntity)
      .set({ revocado: true })
      .where('usuario_id = :usuarioId AND revocado = false', { usuarioId })
      .execute();
  }
}
