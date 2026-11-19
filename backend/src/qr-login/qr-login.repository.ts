import { Injectable, Inject } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';
import { SesionQr } from '../common/domain.types';
import { isUuid } from '../common/helpers/uuid.helper';

const TTL_MINUTES = 2;

@Injectable()
export class QrLoginRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(): Promise<SesionQr> {
    const rows = await this.query<SesionQr>(
      `INSERT INTO sesiones_qr (token, expires_at)
       VALUES (gen_random_uuid(), NOW() + ($1 * interval '1 minute'))
       RETURNING *`,
      [TTL_MINUTES],
    );
    return rows[0];
  }

  async findById(id: string): Promise<SesionQr | null> {
    const rows = await this.query<SesionQr>(
      `SELECT * FROM sesiones_qr WHERE id = $1`,
      [id],
    );
    const session = rows[0];
    if (!session) return null;
    if (
      session.status === 'pending' &&
      new Date() > new Date(session.expires_at)
    ) {
      await this.query(
        `UPDATE sesiones_qr SET status = 'expired' WHERE id = $1`,
        [id],
      );
      return SesionQr.fromRow({ ...session, status: 'expired' });
    }
    return SesionQr.fromRow(session);
  }

  async approve(
    id: string,
    token: string,
    usuario_id: string,
  ): Promise<SesionQr | null> {
    // El token es UUID: uno con otro formato no puede coincidir (evita un error de tipo en PostgreSQL).
    if (!isUuid(token)) return null;
    const rows = await this.query<SesionQr>(
      `UPDATE sesiones_qr
       SET status = 'approved', usuario_id = $1
       WHERE id = $2 AND token = $3 AND status = 'pending' AND expires_at > NOW()
       RETURNING *`,
      [usuario_id, id, token],
    );
    return rows[0] ?? null;
  }

  /**
   * RF-06: entrega el JWT una sola vez. Marca la sesion aprobada como usada de
   * forma atomica; solo una poll recibe la fila (y el token), cualquier otra
   * obtiene null.
   */
  async consumeApproved(id: string, token: string): Promise<SesionQr | null> {
    if (!isUuid(token)) return null;
    const rows = await this.query<SesionQr>(
      `UPDATE sesiones_qr
       SET status = 'expired'
       WHERE id = $1 AND token = $2 AND status = 'approved'
       RETURNING *`,
      [id, token],
    );
    return rows[0] ?? null;
  }
}
