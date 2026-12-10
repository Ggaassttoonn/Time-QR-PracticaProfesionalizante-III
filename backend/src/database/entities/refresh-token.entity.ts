// =============================================================================
// ARCHIVO: backend/src/database/entities/refresh-token.entity.ts
// FUNCION: Entidad TypeORM de la tabla "refresh_tokens".
// Almacena el hash de los tokens de refresco rotatorios y su estado de revocacion.
// =============================================================================
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { UsuarioEntity } from './usuario.entity';

/**
 * Refresh token rotatorio: se guarda solo su hash y se revoca al usarse.
 */
@Entity({ name: 'refresh_tokens' })
export class RefreshTokenEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  usuario_id!: string;

  @Column({ type: 'text', unique: true })
  token_hash!: string;

  @Column({ type: 'boolean', default: false })
  revocado!: boolean;

  @Column({ type: 'timestamptz' })
  expires_at!: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @ManyToOne(() => UsuarioEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario?: UsuarioEntity;

  /** Un refresh token sirve si no fue revocado y no vencio. */
  estaVigente(ahora: Date = new Date()): boolean {
    return (
      !this.revocado && new Date(this.expires_at).getTime() > ahora.getTime()
    );
  }
}
