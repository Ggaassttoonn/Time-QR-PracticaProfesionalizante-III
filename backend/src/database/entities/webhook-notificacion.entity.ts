import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

/**
 * Registro de auditoria de cada notificacion recibida de Mercado Pago.
 */
@Entity({ name: 'webhook_notificaciones' })
export class WebhookNotificacionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', nullable: true })
  tipo!: string | null;

  @Column({ type: 'varchar', nullable: true })
  payment_id!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  payload!: unknown;

  @Column({ type: 'varchar', default: 'recibida' })
  estado!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  processed_at!: Date | null;
}
