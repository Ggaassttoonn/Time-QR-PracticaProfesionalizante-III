import { Injectable, Inject, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Pool, PoolClient, QueryResultRow } from 'pg';
import { Repository } from 'typeorm';
import { transaction } from '../config/database';
import { Entrada, Evento, Pago, PagoEstado } from '../common/domain.types';

@Injectable()
export class PagosRepository {
  constructor(
    @Inject('DATABASE_POOL') private readonly pool: Pool,
    @Optional()
    @InjectRepository(Pago)
    private readonly ormRepo?: Repository<Pago>,
  ) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(input: {
    concepto: string;
    referencia_id: string;
    evento_id?: string | null;
    usuario_id: string;
    monto: number;
  }): Promise<Pago> {
    const rows = await this.query<Pago>(
      `INSERT INTO pagos (concepto, referencia_id, evento_id, usuario_id, monto)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.concepto,
        input.referencia_id,
        input.evento_id ?? null,
        input.usuario_id,
        input.monto,
      ],
    );
    return rows[0];
  }

  async findById(id: string): Promise<Pago | null> {
    const rows = await this.query<Pago>('SELECT * FROM pagos WHERE id = $1', [
      id,
    ]);
    return rows[0] ?? null;
  }

  /** Id del customer de Mercado Pago donde viven las tarjetas guardadas. */
  async getMpCustomerId(usuarioId: string): Promise<string | null> {
    const rows = await this.query<{ mp_customer_id: string | null }>(
      'SELECT mp_customer_id FROM usuarios WHERE id = $1',
      [usuarioId],
    );
    return rows[0]?.mp_customer_id ?? null;
  }

  async setMpCustomerId(usuarioId: string, customerId: string): Promise<void> {
    await this.query('UPDATE usuarios SET mp_customer_id = $1 WHERE id = $2', [
      customerId,
      usuarioId,
    ]);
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
    entradaId: string | null,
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

  async listAprobadosByUsuario(usuarioId: string): Promise<Pago[]> {
    const rows = await this.query<Pago>(
      `SELECT * FROM pagos
       WHERE usuario_id = $1 AND estado = 'aprobado'
       ORDER BY created_at DESC`,
      [usuarioId],
    );
    return rows.map((r) => Pago.fromRow(r));
  }

  /**
   * Carga los pagos aprobados del usuario junto con sus relaciones navegables
   * (entrada -> evento y evento directo) en una sola consulta combinada via ORM,
   * evitando consultas N+1 en la billetera.
   */
  async listAprobadosByUsuarioConRelaciones(
    usuarioId: string,
  ): Promise<Pago[]> {
    if (this.ormRepo) {
      return this.ormRepo
        .createQueryBuilder('pago')
        .leftJoinAndSelect('pago.entrada', 'entrada')
        .leftJoinAndSelect('entrada.evento', 'entradaEvento')
        .leftJoinAndSelect('pago.evento', 'evento')
        .where('pago.usuario_id = :usuarioId', { usuarioId })
        .andWhere('pago.estado = :estado', { estado: 'aprobado' })
        .orderBy('pago.created_at', 'DESC')
        .getMany();
    }

    type JoinedRow = Pago & {
      e_id: string | null;
      e_token: string | null;
      e_evento_id: string | null;
      e_titular_id: string | null;
      e_status: Entrada['status'] | null;
      e_created_at: Date | null;
      e_expires_at: Date | null;
      e_used_at: Date | null;
      ev_id: string | null;
      ev_nombre: string | null;
      ev_lugar: string | null;
      ev_direccion: string | null;
    };

    const rows = await this.query<JoinedRow>(
      `SELECT p.*,
              e.id AS e_id, e.token AS e_token, e.evento_id AS e_evento_id,
              e.titular_id AS e_titular_id, e.status AS e_status,
              e.created_at AS e_created_at, e.expires_at AS e_expires_at, e.used_at AS e_used_at,
              COALESCE(ev_ent.id, ev_pag.id) AS ev_id,
              COALESCE(ev_ent.nombre, ev_pag.nombre) AS ev_nombre,
              COALESCE(ev_ent.lugar, ev_pag.lugar) AS ev_lugar,
              COALESCE(ev_ent.direccion, ev_pag.direccion) AS ev_direccion
       FROM pagos p
       LEFT JOIN entradas e ON e.id = p.entrada_id
       LEFT JOIN eventos ev_ent ON ev_ent.id = e.evento_id
       LEFT JOIN eventos ev_pag ON ev_pag.id = p.evento_id
       WHERE p.usuario_id = $1 AND p.estado = 'aprobado'
       ORDER BY p.created_at DESC`,
      [usuarioId],
    );

    return rows.map((row) => {
      const pago = Pago.fromRow(row);
      if (
        row.e_id &&
        row.e_token &&
        row.e_evento_id &&
        row.e_titular_id &&
        row.e_status
      ) {
        const entrada = Entrada.fromRow({
          id: row.e_id,
          token: row.e_token,
          evento_id: row.e_evento_id,
          titular_id: row.e_titular_id,
          status: row.e_status,
          created_at: row.e_created_at ?? row.created_at,
          expires_at: row.e_expires_at ?? row.created_at,
          used_at: row.e_used_at,
        });
        if (row.ev_id && row.ev_nombre) {
          entrada.evento = Evento.fromRow({
            id: row.ev_id,
            nombre: row.ev_nombre,
            lugar: row.ev_lugar ?? '',
            direccion: row.ev_direccion,
          });
        }
        pago.entrada = entrada;
      }
      if (row.ev_id && row.ev_nombre) {
        pago.evento = Evento.fromRow({
          id: row.ev_id,
          nombre: row.ev_nombre,
          lugar: row.ev_lugar ?? '',
          direccion: row.ev_direccion,
        });
      }
      return pago;
    });
  }

  async findByEntradaId(entradaId: string): Promise<Pago | null> {
    const rows = await this.query<Pago>(
      `SELECT * FROM pagos
       WHERE entrada_id = $1 AND estado = 'aprobado'
       ORDER BY created_at DESC
       LIMIT 1`,
      [entradaId],
    );
    return rows[0] ?? null;
  }

  /**
   * Marca un pago como "usado" (ej: un lugar de estacionamiento validado en
   * puerta) para que deje de aparecer en la billetera del comprador.
   */
  async marcarUsado(id: string): Promise<Pago | null> {
    const rows = await this.query<Pago>(
      `UPDATE pagos SET usado_at = NOW()
       WHERE id = $1 AND estado = 'aprobado' AND usado_at IS NULL
       RETURNING *`,
      [id],
    );
    return rows[0] ?? null;
  }

  async findLatestByUsuarioYReferencia(
    usuarioId: string,
    concepto: string,
    referenciaId: string,
  ): Promise<Pago | null> {
    const rows = await this.query<Pago>(
      `SELECT * FROM pagos
       WHERE usuario_id = $1 AND concepto = $2 AND referencia_id = $3
       ORDER BY created_at DESC
       LIMIT 1`,
      [usuarioId, concepto, referenciaId],
    );
    return rows[0] ?? null;
  }

  /**
   * Corre `fn` dentro de una transaccion propia, para confirmar un pago
   * (y emitir su entrada) de forma atomica ante notificaciones concurrentes
   * del webhook de Mercado Pago.
   */
  async transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    return transaction(this.pool, fn);
  }

  async lockPendienteConClient(
    client: PoolClient,
    id: string,
  ): Promise<Pago | null> {
    const result = await client.query<Pago>(
      'SELECT * FROM pagos WHERE id = $1 FOR UPDATE',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async marcarAprobadoConClient(
    client: PoolClient,
    id: string,
    entradaId: string | null,
    mpPaymentId: string | null,
  ): Promise<Pago> {
    const result = await client.query<Pago>(
      `UPDATE pagos
       SET estado = 'aprobado', entrada_id = $1, mp_payment_id = $2, detalle = NULL
       WHERE id = $3 AND estado = 'pendiente'
       RETURNING *`,
      [entradaId, mpPaymentId, id],
    );
    return result.rows[0];
  }

  async marcarRechazadoConClient(
    client: PoolClient,
    id: string,
    mpPaymentId: string | null,
    detalle: string | null,
  ): Promise<Pago> {
    const result = await client.query<Pago>(
      `UPDATE pagos
       SET estado = 'rechazado', mp_payment_id = $1, detalle = $2
       WHERE id = $3 AND estado = 'pendiente'
       RETURNING *`,
      [mpPaymentId, detalle, id],
    );
    return result.rows[0];
  }
}

export type { PagoEstado };
