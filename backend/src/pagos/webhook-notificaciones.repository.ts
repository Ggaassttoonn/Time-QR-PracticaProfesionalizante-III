import { Injectable, Inject } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class WebhookNotificacionesRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  async registrar(input: {
    tipo?: string;
    paymentId?: string;
    payload: unknown;
  }): Promise<void> {
    try {
      await this.pool.query(
        `INSERT INTO webhook_notificaciones (tipo, payment_id, payload) VALUES ($1, $2, $3)`,
        [
          input.tipo ?? null,
          input.paymentId ?? null,
          JSON.stringify(input.payload),
        ],
      );
    } catch {
      // No bloquear el webhook si falla el registro.
    }
  }

  async marcarProcesada(paymentId: string): Promise<void> {
    try {
      await this.pool.query(
        `UPDATE webhook_notificaciones SET estado = 'procesada', processed_at = NOW() WHERE payment_id = $1`,
        [paymentId],
      );
    } catch {
      // ignore
    }
  }
}
