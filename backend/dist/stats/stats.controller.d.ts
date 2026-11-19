import { StatsService } from './stats.service';
import { Usuario } from '../common/domain.types';
export declare class StatsController {
    private readonly statsService;
    constructor(statsService: StatsService);
    getEventoStats(user: Usuario, id: string): Promise<{
        asistenciaPct: number;
        emitidas: number;
        validas: number;
        usadas: number;
        expiradas: number;
    }>;
    getEventoAccesos(user: Usuario, id: string): Promise<{
        accesos: import("./accesos.repository").AccesoConOperadorRow[];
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
