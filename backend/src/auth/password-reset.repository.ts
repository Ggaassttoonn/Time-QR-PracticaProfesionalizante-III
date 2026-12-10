// =============================================================================
// ARCHIVO: backend/src/auth/password-reset.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "tokens_recuperacion".
// Crea, busca y marca como usados los tokens de un solo uso para resetear clave.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TokenRecuperacionEntity } from '../database/entities';
import { primeraFila } from '../database/raw-rows';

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
  constructor(
    @InjectRepository(TokenRecuperacionEntity)
    private readonly repo: Repository<TokenRecuperacionEntity>,
  ) {}

  async create(
    usuarioId: string,
    token: string,
    expiresAt: Date,
  ): Promise<TokenRecuperacion> {
    const registro = this.repo.create({
      usuario_id: usuarioId,
      token,
      expires_at: expiresAt,
    });
    return this.repo.save(registro);
  }

  async findByToken(token: string): Promise<TokenRecuperacionEntity | null> {
    return this.repo.findOne({ where: { token } });
  }

  async markUsed(token: string): Promise<TokenRecuperacion | null> {
    const resultado = await this.repo
      .createQueryBuilder()
      .update(TokenRecuperacionEntity)
      .set({ usado: true })
      .where('token = :token', { token })
      .returning('*')
      .execute();
    return primeraFila<TokenRecuperacion>(resultado);
  }

  async invalidateForUser(usuarioId: string): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(TokenRecuperacionEntity)
      .set({ usado: true })
      .where('usuario_id = :usuarioId AND usado = false', { usuarioId })
      .execute();
  }
}
