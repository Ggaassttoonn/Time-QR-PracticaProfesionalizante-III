// =============================================================================
// ARCHIVO: backend/src/database/entities/entrada.entity.ts
// FUNCION: Entidad TypeORM de la tabla "entradas".
// Modela la entrada digital con token QR unico, vigencia y estado de uso.
// =============================================================================
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import type { EntradaStatus } from './types';
import { EventoEntity } from './evento.entity';
import { UsuarioEntity } from './usuario.entity';
import { AccesoEntity } from './acceso.entity';
import { PagoEntity } from './pago.entity';

/**
 * Entidad de dominio Entrada.
 * Encapsula vigencia, vencimiento y reglas de presentacion en billetera.
 */
@Entity({ name: 'entradas' })
export class EntradaEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', unique: true })
  token!: string;

  @Column({ type: 'uuid' })
  evento_id!: string;

  @Column({ type: 'uuid' })
  titular_id!: string;

  @Column({
    type: 'enum',
    enum: ['valida', 'usada', 'expirada', 'cancelada'],
    enumName: 'entrada_status',
    default: 'valida',
  })
  status!: EntradaStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @Column({ type: 'timestamptz' })
  expires_at!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  used_at!: Date | null;

  @ManyToOne(() => EventoEntity, (evento) => evento.entradas, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'evento_id' })
  evento?: EventoEntity;

  @ManyToOne(() => UsuarioEntity, (usuario) => usuario.entradas, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'titular_id' })
  titular?: UsuarioEntity;

  @OneToMany(() => AccesoEntity, (acceso) => acceso.entrada)
  accesos?: AccesoEntity[];

  @OneToMany(() => PagoEntity, (pago) => pago.entrada)
  pagos?: PagoEntity[];

  static fromRow(row: Partial<EntradaEntity>): EntradaEntity {
    return Object.assign(new EntradaEntity(), row);
  }

  estaExpirada(ahora = new Date()): boolean {
    return this.status === 'expirada' || ahora > new Date(this.expires_at);
  }

  estaVigente(ahora = new Date()): boolean {
    return this.status === 'valida' && !this.estaExpirada(ahora);
  }

  fueUsada(): boolean {
    return this.status === 'usada';
  }

  estaCancelada(): boolean {
    return this.status === 'cancelada';
  }

  esMostrableEnBilletera(): boolean {
    return this.status === 'valida';
  }

  perteneceA(usuarioId: string): boolean {
    return this.titular_id === usuarioId;
  }
}
