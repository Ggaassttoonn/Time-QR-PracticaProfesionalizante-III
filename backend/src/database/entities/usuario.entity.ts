// =============================================================================
// ARCHIVO: backend/src/database/entities/usuario.entity.ts
// FUNCION: Entidad TypeORM de la tabla "usuarios".
// Modela las cuentas del sistema, su rol, metodos de permisos y proyeccion publica.
// =============================================================================
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import type { Rol, UsuarioPublico } from './types';
import { EventoEntity } from './evento.entity';
import { EntradaEntity } from './entrada.entity';
import { PagoEntity } from './pago.entity';
import { AccesoEntity } from './acceso.entity';
import { SesionQrEntity } from './sesion-qr.entity';

/**
 * Entidad de dominio Usuario.
 * Encapsula reglas de estado, permisos por rol y proyeccion publica.
 */
@Entity({ name: 'usuarios' })
export class UsuarioEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  password_hash!: string;

  @Column({ type: 'varchar', length: 120 })
  nombre!: string;

  @Column({
    type: 'enum',
    enum: ['admin', 'organizer', 'staff', 'participant'],
    enumName: 'rol',
    default: 'participant',
  })
  rol!: Rol;

  @Column({ type: 'boolean', default: true })
  activo!: boolean;

  /** Customer de Mercado Pago donde se guardan las tarjetas del usuario. */
  @Column({ type: 'text', nullable: true })
  mp_customer_id!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at!: Date;

  @OneToMany(() => EventoEntity, (evento) => evento.organizador)
  eventosOrganizados?: EventoEntity[];

  @OneToMany(() => EntradaEntity, (entrada) => entrada.titular)
  entradas?: EntradaEntity[];

  @OneToMany(() => PagoEntity, (pago) => pago.usuario)
  pagos?: PagoEntity[];

  @OneToMany(() => AccesoEntity, (acceso) => acceso.operador)
  accesosOperados?: AccesoEntity[];

  @OneToMany(() => SesionQrEntity, (sesion) => sesion.usuario)
  sesionesQr?: SesionQrEntity[];

  static fromRow(row: Partial<UsuarioEntity>): UsuarioEntity {
    return Object.assign(new UsuarioEntity(), row);
  }

  estaActivo(): boolean {
    return this.activo !== false;
  }

  esAdmin(): boolean {
    return this.rol === 'admin';
  }

  esOrganizador(): boolean {
    return this.rol === 'organizer';
  }

  tieneRol(...roles: Rol[]): boolean {
    return roles.includes(this.rol);
  }

  puedeGestionarEvento(organizadorId: string): boolean {
    return (
      this.esAdmin() || (this.esOrganizador() && this.id === organizadorId)
    );
  }

  puedeValidarEntradas(organizadorId?: string): boolean {
    if (this.esAdmin() || this.rol === 'staff') {
      return true;
    }
    if (organizadorId) {
      return this.puedeGestionarEvento(organizadorId);
    }
    return this.esOrganizador();
  }

  puedeComprarEntradas(): boolean {
    return this.rol !== 'organizer';
  }

  toPublico(): UsuarioPublico {
    return {
      id: this.id,
      email: this.email,
      name: this.nombre,
      rol: this.rol,
    };
  }
}
