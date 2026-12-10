// =============================================================================
// ARCHIVO: backend/src/database/entities/tokens-recuperacion.entity.ts
// FUNCION: Entidad TypeORM de la tabla "tokens_recuperacion".
// Almacena tokens temporales de un solo uso para restablecer la contrasena.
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
 * Token de un solo uso para recuperar la contrasena por email.
 */
@Entity({ name: 'tokens_recuperacion' })
export class TokenRecuperacionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  usuario_id!: string;

  @Column({ type: 'varchar', unique: true })
  token!: string;

  @Column({ type: 'boolean', default: false })
  usado!: boolean;

  @Column({ type: 'timestamptz' })
  expires_at!: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @ManyToOne(() => UsuarioEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario?: UsuarioEntity;

  /** Un token de recuperacion sirve una sola vez y solo hasta su vencimiento. */
  puedeUsarse(ahora: Date = new Date()): boolean {
    return !this.usado && new Date(this.expires_at).getTime() > ahora.getTime();
  }
}
