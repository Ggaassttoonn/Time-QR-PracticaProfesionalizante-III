import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';
import { EventosRepository } from '../eventos/eventos.repository';
import { Acceso, Usuario } from '../common/domain.types';
import { canManageEvent } from '../common/helpers/roles.helper';

export type AccesoConOperador = Acceso & { operador_email: string | null };

@Injectable()
export class StatsService {
  constructor(
    @Inject('DATABASE_POOL') private readonly pool: Pool,
    private readonly eventosRepository: EventosRepository,
  ) {}

  private async query<T extends QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  /** RF-20: metricas de un evento (emitidas, validas, usadas, expiradas, % asistencia). */
  async getEventoStats(user: Usuario, eventoId: string) {
    const evento = await this.eventosRepository.findById(eventoId);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ForbiddenException('No autorizado');
    }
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
      [eventoId],
    );
    const s = rows[0];
    const asistenciaPct =
      s.emitidas > 0 ? Math.round((s.usadas / s.emitidas) * 1000) / 10 : 0;
    return { ...s, asistenciaPct };
  }

  /** RF-19: historial de validaciones/anulaciones de un evento. */
  async getEventoAccesos(user: Usuario, eventoId: string) {
    const evento = await this.eventosRepository.findById(eventoId);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    // Mismo criterio que getEventoStats: el historial (con emails de
    // operadores) solo lo ve el admin o el dueño del evento.
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ForbiddenException('No autorizado');
    }
    const accesos = await this.query<AccesoConOperador>(
      `SELECT a.id, a.entrada_id, a.evento_id, a.operador_id,
              u.email AS operador_email, a.resultado, a.detalle, a.created_at
       FROM accesos a
       LEFT JOIN usuarios u ON u.id = a.operador_id
       WHERE a.evento_id = $1
       ORDER BY a.created_at DESC
       LIMIT 200`,
      [eventoId],
    );
    return { accesos };
  }

  /** RF-20: stats globales + eventos activos (solo admin). */
  async getGlobalStats() {
    const [entradas, eventos] = await Promise.all([
      this.query<{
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
         FROM entradas`,
      ),
      this.query<{ total: number; activos: number }>(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE estado = 'publicado' AND fecha_hora >= NOW())::int AS activos
         FROM eventos`,
      ),
    ]);
    const e = entradas[0];
    const asistenciaPct =
      e.emitidas > 0 ? Math.round((e.usadas / e.emitidas) * 1000) / 10 : 0;
    return {
      ...e,
      asistenciaPct,
      eventosActivos: eventos[0]?.activos ?? 0,
      totalEventos: eventos[0]?.total ?? 0,
    };
  }
}
