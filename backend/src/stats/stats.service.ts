// =============================================================================
// ARCHIVO: backend/src/stats/stats.service.ts
// FUNCION: Calcula metricas globales y por evento (emitidas, usadas, porcentaje
// de asistencia y eventos activos) y devuelve el historial de accesos.
// =============================================================================
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { Acceso, Usuario } from '../common/domain.types';
import { canManageEvent } from '../common/helpers/roles.helper';
import { AccesoConOperadorRow, AccesosRepository } from './accesos.repository';

export type AccesoConOperador = Acceso & { operador_email: string | null };

function asistencia(emitidas: number, usadas: number): number {
  return emitidas > 0 ? Math.round((usadas / emitidas) * 1000) / 10 : 0;
}

@Injectable()
export class StatsService {
  constructor(
    private readonly eventosRepository: EventosRepository,
    private readonly entradasRepository: EntradasRepository,
    private readonly accesosRepository: AccesosRepository,
  ) {}

  /** RF-20: metricas de un evento (emitidas, validas, usadas, expiradas, % asistencia). */
  async getEventoStats(user: Usuario, eventoId: string) {
    const evento = await this.eventosRepository.findById(eventoId);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ForbiddenException('No autorizado');
    }
    const s = await this.entradasRepository.countByEvento(eventoId);
    return { ...s, asistenciaPct: asistencia(s.emitidas, s.usadas) };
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
    const accesos = await this.accesosRepository.listarPorEvento(eventoId);
    return { accesos };
  }

  /** RF-20: stats globales + eventos activos (solo admin). */
  async getGlobalStats() {
    const [e, eventos] = await Promise.all([
      this.entradasRepository.resumenGlobal(),
      this.eventosRepository.conteoGlobal(),
    ]);
    return {
      ...e,
      asistenciaPct: asistencia(e.emitidas, e.usadas),
      eventosActivos: eventos.activos,
      totalEventos: eventos.total,
    };
  }
}

export type { AccesoConOperadorRow };
