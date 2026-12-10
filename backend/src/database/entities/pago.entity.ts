// =============================================================================
// ARCHIVO: backend/src/database/entities/pago.entity.ts
// FUNCION: Entidad TypeORM de la tabla "pagos".
// Representa cobros por entradas, catering o estacionamiento via Mercado Pago.
// =============================================================================
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import type { PagoEstado } from './types';
import { UsuarioEntity } from './usuario.entity';
import { EventoEntity } from './evento.entity';
import { EntradaEntity } from './entrada.entity';

/**
 * Entidad de dominio Pago.
 * Representa relaciones navegables hacia usuario, evento y entrada,
 * junto con reglas de estado y consumo en billetera.
 */
@Entity({ name: 'pagos' })
export class PagoEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 60 })
  concepto!: string;

  @Column({ type: 'text', nullable: true })
  referencia_id!: string | null;

  @Column({ type: 'uuid', nullable: true })
  evento_id!: string | null;

  @Column({ type: 'uuid' })
  usuario_id!: string;

  @Column({ type: 'uuid', nullable: true })
  entrada_id!: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  monto!: string | number;

  @Column({
    type: 'enum',
    enum: ['pendiente', 'aprobado', 'rechazado', 'reembolsado'],
    enumName: 'pago_estado',
    default: 'pendiente',
  })
  estado!: PagoEstado;

  @Column({ type: 'varchar', length: 255, nullable: true })
  mp_preference_id!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  mp_payment_id!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  mp_refund_id!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  reembolsado_at!: Date | null;

  @Column({ type: 'text', nullable: true })
  detalle!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  usado_at!: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at!: Date;

  @ManyToOne(() => UsuarioEntity, (usuario) => usuario.pagos, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'usuario_id' })
  usuario?: UsuarioEntity;

  @ManyToOne(() => EventoEntity, (evento) => evento.pagos, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'evento_id' })
  evento?: EventoEntity | null;

  @ManyToOne(() => EntradaEntity, (entrada) => entrada.pagos, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'entrada_id' })
  entrada?: EntradaEntity | null;

  static fromRow(row: Partial<PagoEntity>): PagoEntity {
    return Object.assign(new PagoEntity(), row);
  }

  estaAprobado(): boolean {
    return this.estado === 'aprobado';
  }

  estaPendiente(): boolean {
    return this.estado === 'pendiente';
  }

  fueUsado(): boolean {
    return this.usado_at !== null && this.usado_at !== undefined;
  }

  getMontoNumerico(): number {
    return Number(this.monto) || 0;
  }

  perteneceA(usuarioId: string): boolean {
    return this.usuario_id === usuarioId;
  }

  esConsumoDisponibleEnBilletera(): boolean {
    return this.estaAprobado() && !this.fueUsado();
  }
}
