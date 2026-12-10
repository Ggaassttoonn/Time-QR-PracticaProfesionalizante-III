// =============================================================================
// ARCHIVO: backend/src/pagos/webhook-notificaciones.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "webhook_notificaciones".
// Registra y audita cada notificacion entrante del webhook de Mercado Pago.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WebhookNotificacionEntity } from '../database/entities';

@Injectable()
export class WebhookNotificacionesRepository {
  constructor(
    @InjectRepository(WebhookNotificacionEntity)
    private readonly repo: Repository<WebhookNotificacionEntity>,
  ) {}

  async registrar(input: {
    tipo?: string;
    paymentId?: string;
    payload: unknown;
  }): Promise<void> {
    try {
      await this.repo.insert({
        tipo: input.tipo ?? null,
        payment_id: input.paymentId ?? null,
        payload: input.payload as object,
      });
    } catch {
      // No bloquear el webhook si falla el registro.
    }
  }

  async marcarProcesada(paymentId: string): Promise<void> {
    try {
      await this.repo
        .createQueryBuilder()
        .update(WebhookNotificacionEntity)
        .set({ estado: 'procesada', processed_at: () => 'NOW()' })
        .where('payment_id = :paymentId', { paymentId })
        .execute();
    } catch {
      // ignore
    }
  }
}
