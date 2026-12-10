// =============================================================================
// ARCHIVO: backend/src/database/entities/evento.entity.ts
// FUNCION: Entidad TypeORM de la tabla "eventos".
// Modela los eventos, su organizador, aforo, estado, precio y relaciones hijas.
// =============================================================================
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import type { EventoEstado } from './types';
import { UsuarioEntity } from './usuario.entity';
import { EntradaEntity } from './entrada.entity';
import { CateringEntity } from './catering.entity';
import { EstacionamientoEntity } from './estacionamiento.entity';
import { PagoEntity } from './pago.entity';
import { AccesoEntity } from './acceso.entity';

/**
 * Entidad de dominio Evento.
 * Modela sus relaciones navegables y reglas de negocio (publicacion, aforo, visibilidad).
 */
@Entity({ name: 'eventos' })
export class EventoEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  organizador_id!: string;

  @Column({ type: 'varchar', length: 160 })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ type: 'varchar', length: 200 })
  lugar!: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  direccion?: string | null;

  @Column({ type: 'timestamptz' })
  fecha_hora!: Date;

  @Column({ type: 'integer' })
  entradas_disponibles?: number;

  aforo?: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imagen_url!: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  ticket_imagen_url!: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  precio!: string | number;

  @Column({
    type: 'enum',
    enum: ['borrador', 'publicado', 'cancelado'],
    enumName: 'evento_estado',
    default: 'borrador',
  })
  estado!: EventoEstado;

  @Column({ type: 'boolean', default: false })
  tiene_catering!: boolean;

  @Column({ type: 'boolean', default: false })
  tiene_estacionamiento!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at!: Date;

  @ManyToOne(() => UsuarioEntity, (usuario) => usuario.eventosOrganizados, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'organizador_id' })
  organizador?: UsuarioEntity;

  @OneToMany(() => EntradaEntity, (entrada) => entrada.evento)
  entradas?: EntradaEntity[];

  @OneToMany(() => CateringEntity, (item) => item.evento)
  itemsCatering?: CateringEntity[];

  @OneToMany(() => EstacionamientoEntity, (est) => est.evento)
  estacionamientos?: EstacionamientoEntity[];

  @OneToMany(() => PagoEntity, (pago) => pago.evento)
  pagos?: PagoEntity[];

  @OneToMany(() => AccesoEntity, (acceso) => acceso.evento)
  accesos?: AccesoEntity[];

  static fromRow(row: Partial<EventoEntity>): EventoEntity {
    const entity = Object.assign(new EventoEntity(), row);
    if (
      entity.aforo === undefined &&
      entity.entradas_disponibles !== undefined
    ) {
      entity.aforo = entity.entradas_disponibles;
    }
    return entity;
  }

  estaPublicado(): boolean {
    return this.estado === 'publicado';
  }

  estaCancelado(): boolean {
    return this.estado === 'cancelado';
  }

  getPrecioNumerico(): number {
    const n = Number(this.precio);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  esGratuito(): boolean {
    return this.getPrecioNumerico() === 0;
  }

  getCupoDisponible(): number {
    return this.entradas_disponibles ?? this.aforo ?? 0;
  }

  tieneCupo(): boolean {
    return this.getCupoDisponible() > 0;
  }

  puedeEmitirEntradas(): boolean {
    return this.estaPublicado() && this.tieneCupo();
  }

  esGestionadoPor(usuario: UsuarioEntity): boolean {
    return usuario.puedeGestionarEvento(this.organizador_id);
  }

  esVisiblePara(usuario?: UsuarioEntity | null): boolean {
    if (this.estaPublicado()) return true;
    if (!usuario) return false;
    return this.esGestionadoPor(usuario);
  }
}
