// =============================================================================
// ARCHIVO: backend/src/database/entities/estacionamiento.entity.ts
// FUNCION: Entidad TypeORM de la tabla "estacionamientos".
// Modela sectores o playas de estacionamiento, cupos, ocupacion, precio y zonas.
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
import type { EstacionamientoEstado, EstacionamientoZona } from './types';
import { EventoEntity } from './evento.entity';

/**
 * Entidad de dominio Estacionamiento.
 */
@Entity({ name: 'estacionamientos' })
export class EstacionamientoEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  evento_id!: string | null;

  @Column({ type: 'varchar', length: 160 })
  nombre!: string;

  @Column({ type: 'varchar', length: 200 })
  lugar!: string;

  @Column({ type: 'integer' })
  capacidad!: number;

  @Column({ type: 'integer', default: 0 })
  ocupados!: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  precio!: string | number;

  @Column({
    type: 'enum',
    enum: ['disponible', 'lleno', 'cerrado'],
    enumName: 'estacionamiento_estado',
    default: 'disponible',
  })
  estado!: EstacionamientoEstado;

  @Column({ type: 'jsonb', nullable: true })
  zonas?: EstacionamientoZona[] | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at!: Date;

  @ManyToOne(() => EventoEntity, (evento) => evento.estacionamientos, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'evento_id' })
  evento?: EventoEntity | null;

  static fromRow(row: Partial<EstacionamientoEntity>): EstacionamientoEntity {
    return Object.assign(new EstacionamientoEntity(), row);
  }

  lugaresDisponibles(): number {
    return Math.max(0, this.capacidad - this.ocupados);
  }

  estaDisponible(): boolean {
    return this.estado === 'disponible' && this.lugaresDisponibles() > 0;
  }

  getPrecioNumerico(): number {
    return Number(this.precio) || 0;
  }

  estaCerrado(): boolean {
    return this.estado === 'cerrado';
  }

  /**
   * Registra un vehiculo que entra. Devuelve la nueva ocupacion o null si no
   * hay lugar (cerrado, lleno o sin cupo libre).
   */
  registrarIngreso(): OcupacionEstacionamiento | null {
    if (this.estaCerrado() || this.estado === 'lleno') return null;
    if (this.lugaresDisponibles() <= 0) return null;
    return this.ocupacionCon(Number(this.ocupados) + 1);
  }

  /**
   * Registra un vehiculo que sale. Devuelve la nueva ocupacion o null si no
   * hay vehiculos registrados.
   */
  registrarEgreso(): OcupacionEstacionamiento | null {
    if (Number(this.ocupados) <= 0) return null;
    return this.ocupacionCon(Number(this.ocupados) - 1);
  }

  private ocupacionCon(ocupados: number): OcupacionEstacionamiento {
    const capacidad = Number(this.capacidad);
    return {
      ocupados,
      estado: ocupados >= capacidad ? 'lleno' : 'disponible',
      libres: Math.max(capacidad - ocupados, 0),
    };
  }
}

export type OcupacionEstacionamiento = {
  ocupados: number;
  estado: EstacionamientoEstado;
  libres: number;
};
