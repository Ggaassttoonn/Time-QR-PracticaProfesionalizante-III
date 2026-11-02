import { Injectable, Inject } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';
import { Pago, PagoEstado } from '../common/domain.types';

@Injectable()
export class PagosRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(input: {
    evento_id: string;
    usuario_id: string;
    monto: number;
  }): Promise<Pago> {
    const rows = await this.query<Pago>(
      `INSERT INTO pagos (evento_id, usuario_id, monto)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [input.evento_id, input.usuario_id, input.monto],
    );
    return rows[0];
  }

  async findById(id: string): Promise<Pago | null> {
    const rows = await this.query<Pago>('SELECT * FROM pagos WHERE id = $1', [
      id,
    ]);
    return rows[0] ?? null;
  }

  async setPreference(id: string, mpPreferenceId: string): Promise<Pago> {
    const rows = await this.query<Pago>(
      `UPDATE pagos SET mp_preference_id = $1 WHERE id = $2 RETURNING *`,
      [mpPreferenceId, id],
    );
    return rows[0];
  }

  async marcarAprobado(
    id: string,
    entradaId: string,
    mpPaymentId: string | null,
  ): Promise<Pago> {
    const rows = await this.query<Pago>(
      `UPDATE pagos
       SET estado = 'aprobado', entrada_id = $1, mp_payment_id = $2, detalle = NULL
       WHERE id = $3 AND estado = 'pendiente'
       RETURNING *`,
      [entradaId, mpPaymentId, id],
    );
    return rows[0];
  }

  async marcarRechazado(
    id: string,
    mpPaymentId: string | null,
    detalle: string | null,
  ): Promise<Pago> {
    const rows = await this.query<Pago>(
      `UPDATE pagos
       SET estado = 'rechazado', mp_payment_id = $1, detalle = $2
       WHERE id = $3 AND estado = 'pendiente'
       RETURNING *`,
      [mpPaymentId, detalle, id],
    );
    return rows[0];
  }

  async findByMpPaymentId(mpPaymentId: string): Promise<Pago | null> {
    const rows = await this.query<Pago>(
      'SELECT * FROM pagos WHERE mp_payment_id = $1',
      [mpPaymentId],
    );
    return rows[0] ?? null;
  }
}

export type { PagoEstado };
