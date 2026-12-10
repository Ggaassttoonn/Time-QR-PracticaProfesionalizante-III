// =============================================================================
// ARCHIVO: backend/src/database/entities/catering.entity.ts
// FUNCION: Entidad TypeORM de la tabla "catering".
// Modela cada producto o servicio gastronomico perteneciente a un evento.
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
import { EventoEntity } from './evento.entity';

/**
 * Entidad de dominio Catering.
 */
@Entity({ name: 'catering' })
export class CateringEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  evento_id!: string;

  @Column({ type: 'varchar', length: 60 })
  categoria!: string;

  @Column({ type: 'varchar', length: 160 })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  precio!: string | number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imagen_url?: string | null;

  @Column({ type: 'boolean', default: true })
  activo!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at!: Date;

  @ManyToOne(() => EventoEntity, (evento) => evento.itemsCatering, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'evento_id' })
  evento?: EventoEntity;

  static fromRow(row: Partial<CateringEntity>): CateringEntity {
    return Object.assign(new CateringEntity(), row);
  }

  estaDisponible(): boolean {
    return this.activo !== false;
  }

  getPrecioNumerico(): number {
    return Number(this.precio) || 0;
  }
}
