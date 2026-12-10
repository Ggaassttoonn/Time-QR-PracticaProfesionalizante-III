// =============================================================================
// ARCHIVO: backend/src/database/entities/acceso.entity.ts
// FUNCION: Entidad TypeORM de la tabla "accesos".
// Registra el historial de auditoria de cada validacion o anulacion de entrada.
// =============================================================================
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import type { AccesoResultado } from './types';
import { EntradaEntity } from './entrada.entity';
import { EventoEntity } from './evento.entity';
import { UsuarioEntity } from './usuario.entity';

/**
 * Entidad de dominio Acceso (auditoria de validaciones en puerta).
 */
@Entity({ name: 'accesos' })
export class AccesoEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  entrada_id!: string;

  @Column({ type: 'uuid' })
  evento_id!: string;

  @Column({ type: 'uuid' })
  operador_id!: string;

  @Column({
    type: 'enum',
    enum: ['aceptada', 'rechazada', 'usada', 'expirada'],
    enumName: 'acceso_resultado',
  })
  resultado!: AccesoResultado;

  @Column({ type: 'varchar', length: 240, nullable: true })
  detalle!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @ManyToOne(() => EntradaEntity, (entrada) => entrada.accesos, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'entrada_id' })
  entrada?: EntradaEntity;

  @ManyToOne(() => EventoEntity, (evento) => evento.accesos, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'evento_id' })
  evento?: EventoEntity;

  @ManyToOne(() => UsuarioEntity, (usuario) => usuario.accesosOperados, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'operador_id' })
  operador?: UsuarioEntity;

  static fromRow(row: Partial<AccesoEntity>): AccesoEntity {
    return Object.assign(new AccesoEntity(), row);
  }

  fueAceptado(): boolean {
    return this.resultado === 'aceptada';
  }
}
