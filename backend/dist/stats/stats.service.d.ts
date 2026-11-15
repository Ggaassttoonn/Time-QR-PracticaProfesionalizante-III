import { Pool } from 'pg';
import { EventosRepository } from '../eventos/eventos.repository';
import { Acceso, Usuario } from '../common/domain.types';
export type AccesoConOperador = Acceso & {
    operador_email: string | null;
};
export declare class StatsService {
    private readonly pool;
    private readonly eventosRepository;
    constructor(pool: Pool, eventosRepository: EventosRepository);
    private query;
    getEventoStats(user: Usuario, eventoId: string): Promise<{
        asistenciaPct: number;
        emitidas: number;
        validas: number;
        usadas: number;
        expiradas: number;
    }>;
    getEventoAccesos(user: Usuario, eventoId: string): Promise<{
        accesos: AccesoConOperador[];
    }>;
    getGlobalStats(): Promise<{
        asistenciaPct: number;
        eventosActivos: number;
        totalEventos: number;
        emitidas: number;
        validas: number;
        usadas: number;
        expiradas: number;
    }>;
}
