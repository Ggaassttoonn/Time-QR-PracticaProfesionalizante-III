import { Injectable, Inject, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Pool, PoolClient, QueryResultRow } from 'pg';
import { Repository } from 'typeorm';
import { Entrada, EntradaStatus, Evento } from '../common/domain.types';
import { transaction } from '../config/database';

@Injectable()
export class EntradasRepository {
  constructor(
    @Inject('DATABASE_POOL') private readonly pool: Pool,
    @Optional()
    @InjectRepository(Entrada)
    private readonly ormRepo?: Repository<Entrada>,
  ) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  async create(
    evento_id: string,
    titular_id: string,
    ttlHours = 24,
  ): Promise<Entrada> {
    return transaction(this.pool, (client: PoolClient) =>
      this.crearConClient(client, evento_id, titular_id, ttlHours),
    );
  }

  /**
   * Igual que `create`, pero corre dentro de una transaccion/cliente ya
   * abiertos por el llamador (p. ej. PagosService al confirmar un pago),
   * para que el alta de la entrada y el cambio de estado del pago sean
   * atomicos entre si.
   */
  async crearConClient(
    client: PoolClient,
    evento_id: string,
    titular_id: string,
    ttlHours = 24,
  ): Promise<Entrada> {
    const evento = await client.query<{
      entradas_disponibles: number;
      estado: string;
    }>(
      'SELECT entradas_disponibles, estado FROM eventos WHERE id = $1 FOR UPDATE',
      [evento_id],
    );
    if (evento.rows.length === 0) {
      throw new Error('EVENTO_NO_ENCONTRADO');
    }
    if (evento.rows[0].estado !== 'publicado') {
      throw new Error('EVENTO_NO_PUBLICADO');
    }

    const disponibles = evento.rows[0].entradas_disponibles;
    if (disponibles <= 0) {
      throw new Error('AFORO_COMPLETO');
    }

    await client.query(
      'UPDATE eventos SET entradas_disponibles = entradas_disponibles - 1 WHERE id = $1',
      [evento_id],
    );

    const result = await client.query<Entrada>(
      `INSERT INTO entradas (token, evento_id, titular_id, expires_at)
       VALUES (gen_random_uuid(), $1, $2, NOW() + ($3 * interval '1 hour'))
       RETURNING *`,
      [evento_id, titular_id, ttlHours],
    );
    return result.rows[0];
  }

  async findByToken(token: string): Promise<Entrada | null> {
    const rows = await this.query<Entrada>(
      'SELECT * FROM entradas WHERE token = $1',
      [token],
    );
    return rows[0] ?? null;
  }

  async findById(id: string): Promise<Entrada | null> {
    const rows = await this.query<Entrada>(
      'SELECT * FROM entradas WHERE id = $1',
      [id],
    );
    return rows[0] ?? null;
  }

  async list(
    filters: {
      evento_id?: string;
      titular_id?: string;
      organizador_id?: string;
      status?: EntradaStatus;
    } = {},
  ): Promise<Entrada[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filters.evento_id) {
      values.push(filters.evento_id);
      conditions.push(`evento_id = $${values.length}`);
    }
    if (filters.organizador_id) {
      values.push(filters.organizador_id);
      conditions.push(
        `evento_id IN (SELECT id FROM eventos WHERE organizador_id = $${values.length})`,
      );
    }
    if (filters.titular_id) {
      values.push(filters.titular_id);
      conditions.push(`titular_id = $${values.length}`);
    }
    if (filters.status) {
      values.push(filters.status);
      conditions.push(`status = $${values.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await this.query<Entrada>(
      `SELECT * FROM entradas ${whereClause} ORDER BY created_at DESC`,
      values,
    );
    return rows.map((r) => Entrada.fromRow(r));
  }

  /**
   * Lista las entradas del titular cargando su relacion `evento` en una sola
   * consulta combinada (sin N+1).
   */
  async listConEventoByTitular(titularId: string): Promise<Entrada[]> {
    if (this.ormRepo) {
      return this.ormRepo
        .createQueryBuilder('entrada')
        .leftJoinAndSelect('entrada.evento', 'evento')
        .where('entrada.titular_id = :titularId', { titularId })
        .orderBy('entrada.created_at', 'DESC')
        .getMany();
    }

    type JoinedRow = Entrada & {
      ev_id: string | null;
      ev_nombre: string | null;
      ev_lugar: string | null;
      ev_direccion: string | null;
    };

    const rows = await this.query<JoinedRow>(
      `SELECT e.*,
              ev.id AS ev_id,
              ev.nombre AS ev_nombre,
              ev.lugar AS ev_lugar,
              ev.direccion AS ev_direccion
       FROM entradas e
       LEFT JOIN eventos ev ON ev.id = e.evento_id
       WHERE e.titular_id = $1
       ORDER BY e.created_at DESC`,
      [titularId],
    );

    return rows.map((row) => {
      const entrada = Entrada.fromRow(row);
      if (row.ev_id && row.ev_nombre) {
        entrada.evento = Evento.fromRow({
          id: row.ev_id,
          nombre: row.ev_nombre,
          lugar: row.ev_lugar ?? '',
          direccion: row.ev_direccion,
        });
      }
      return entrada;
    });
  }

  async countByEvento(evento_id: string): Promise<{
    emitidas: number;
    validas: number;
    usadas: number;
    expiradas: number;
  }> {
    const rows = await this.query<{
      emitidas: number;
      validas: number;
      usadas: number;
      expiradas: number;
    }>(
      `SELECT
         COUNT(*)::int AS emitidas,
         COUNT(*) FILTER (WHERE status = 'valida')::int AS validas,
         COUNT(*) FILTER (WHERE status = 'usada')::int AS usadas,
         COUNT(*) FILTER (WHERE status = 'expirada')::int AS expiradas
       FROM entradas WHERE evento_id = $1`,
      [evento_id],
    );
    return rows[0];
  }

  async marcarUsada(
    id: string,
    operador_id: string,
  ): Promise<{ entrada: Entrada; yaEstabaUsada: boolean }> {
    return transaction(this.pool, async (client: PoolClient) => {
      const entradaRes = await client.query<Entrada>(
        'SELECT * FROM entradas WHERE id = $1 FOR UPDATE',
        [id],
      );
      if (entradaRes.rows.length === 0) {
        throw new Error('ENTRADA_NO_ENCONTRADA');
      }
      const entrada = entradaRes.rows[0];

      if (entrada.status === 'usada') {
        await client.query(
          `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
           VALUES ($1, $2, $3, 'usada', 'La entrada ya habia sido usada')`,
          [entrada.id, entrada.evento_id, operador_id],
        );
        return { entrada, yaEstabaUsada: true };
      }

      if (entrada.status === 'cancelada') {
        await client.query(
          `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
           VALUES ($1, $2, $3, 'rechazada', 'La entrada esta cancelada')`,
          [entrada.id, entrada.evento_id, operador_id],
        );
        return { entrada, yaEstabaUsada: false };
      }

      if (
        entrada.status === 'expirada' ||
        new Date() > new Date(entrada.expires_at)
      ) {
        if (entrada.status !== 'expirada') {
          await client.query(
            `UPDATE entradas SET status = 'expirada' WHERE id = $1`,
            [id],
          );
          entrada.status = 'expirada';
        }
        await client.query(
          `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
           VALUES ($1, $2, $3, 'expirada', 'La entrada esta expirada')`,
          [entrada.id, entrada.evento_id, operador_id],
        );
        return { entrada, yaEstabaUsada: false };
      }

      const updateRes = await client.query<Entrada>(
        `UPDATE entradas SET status = 'usada', used_at = NOW() WHERE id = $1 RETURNING *`,
        [id],
      );
      const updated = updateRes.rows[0];

      // Al validar la entrada del titular en el evento, se marcan como usados
      // todos sus consumos/compras aprobados de ese mismo evento (catering,
      // estacionamiento, etc.) para que sus QR desaparezcan de la billetera.
      await client.query(
        `UPDATE pagos SET usado_at = NOW()
         WHERE usuario_id = $1
           AND evento_id = $2
           AND estado = 'aprobado'
           AND usado_at IS NULL`,
        [updated.titular_id, updated.evento_id],
      );

      await client.query(
        `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
         VALUES ($1, $2, $3, 'aceptada', 'Acceso aceptado')`,
        [updated.id, updated.evento_id, operador_id],
      );

      return { entrada: updated, yaEstabaUsada: false };
    });
  }

  async cancelar(id: string): Promise<Entrada> {
    return transaction(this.pool, (client: PoolClient) =>
      this.cancelarConClient(client, id),
    );
  }

  /**
   * Igual que `cancelar`, pero corre dentro de una transaccion/cliente ya
   * abiertos por el llamador (PagosService, para que la anulacion de la
   * entrada y el reembolso del pago sean atomicos entre si).
   */
  async cancelarConClient(client: PoolClient, id: string): Promise<Entrada> {
    const entradaRes = await client.query<Entrada>(
      'SELECT * FROM entradas WHERE id = $1 FOR UPDATE',
      [id],
    );
    if (entradaRes.rows.length === 0) {
      throw new Error('ENTRADA_NO_ENCONTRADA');
    }
    const entrada = entradaRes.rows[0];
    if (entrada.status === 'cancelada') {
      return entrada;
    }
    if (entrada.status === 'usada') {
      throw new Error('ENTRADA_YA_USADA');
    }
    const updateRes = await client.query<Entrada>(
      `UPDATE entradas SET status = 'cancelada' WHERE id = $1 RETURNING *`,
      [id],
    );
    await client.query(
      'UPDATE eventos SET entradas_disponibles = entradas_disponibles + 1 WHERE id = $1',
      [entrada.evento_id],
    );
    return updateRes.rows[0];
  }

  async expirar(
    id: string,
    operador_id: string,
  ): Promise<{ entrada: Entrada; yaEstabaUsada: boolean }> {
    return transaction(this.pool, async (client: PoolClient) => {
      const entradaRes = await client.query<Entrada>(
        'SELECT * FROM entradas WHERE id = $1 FOR UPDATE',
        [id],
      );
      if (entradaRes.rows.length === 0) {
        throw new Error('ENTRADA_NO_ENCONTRADA');
      }
      const entrada = entradaRes.rows[0];

      // No se pisa el estado 'usada': conserva la evidencia del acceso y las
      // metricas de asistencia.
      if (entrada.status === 'usada') {
        await client.query(
          `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
           VALUES ($1, $2, $3, 'usada', 'No se puede expirar una entrada ya usada')`,
          [entrada.id, entrada.evento_id, operador_id],
        );
        return { entrada, yaEstabaUsada: true };
      }

      const updateRes = await client.query<Entrada>(
        `UPDATE entradas SET status = 'expirada' WHERE id = $1 RETURNING *`,
        [id],
      );
      const updated = updateRes.rows[0];

      await client.query(
        `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
         VALUES ($1, $2, $3, 'expirada', 'Expiracion manual')`,
        [updated.id, updated.evento_id, operador_id],
      );

      return { entrada: updated, yaEstabaUsada: false };
    });
  }
}
