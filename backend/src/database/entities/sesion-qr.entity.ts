// =============================================================================
// ARCHIVO: backend/src/database/entities/sesion-qr.entity.ts
// FUNCION: Entidad TypeORM de la tabla "sesiones_qr".
// Modela las sesiones temporales de inicio de sesion mediante codigo QR.
// =============================================================================
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import type { SesionQrStatus } from './types';
import { UsuarioEntity } from './usuario.entity';

/**
 * Entidad de dominio SesionQr (login alternativo por QR).
 */
@Entity({ name: 'sesiones_qr' })
export class SesionQrEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  token!: string;

  @Column({ type: 'uuid', nullable: true })
  usuario_id!: string | null;

  @Column({
    type: 'enum',
    enum: ['pending', 'approved', 'expired'],
    enumName: 'sesion_qr_status',
    default: 'pending',
  })
  status!: SesionQrStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @Column({ type: 'timestamptz' })
  expires_at!: Date;

  @ManyToOne(() => UsuarioEntity, (usuario) => usuario.sesionesQr, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'usuario_id' })
  usuario?: UsuarioEntity | null;

  static fromRow(row: Partial<SesionQrEntity>): SesionQrEntity {
    return Object.assign(new SesionQrEntity(), row);
  }

  estaExpirada(ahora = new Date()): boolean {
    return this.status === 'expired' || ahora > new Date(this.expires_at);
  }

  estaAprobada(): boolean {
    return this.status === 'approved';
  }
}
