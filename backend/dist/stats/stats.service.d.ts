import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { Acceso, Usuario } from '../common/domain.types';
import { AccesoConOperadorRow, AccesosRepository } from './accesos.repository';
export type AccesoConOperador = Acceso & {
    operador_email: string | null;
};
export declare class StatsService {
    private readonly eventosRepository;
    private readonly entradasRepository;
    private readonly accesosRepository;
    constructor(eventosRepository: EventosRepository, entradasRepository: EntradasRepository, accesosRepository: AccesosRepository);
    getEventoStats(user: Usuario, eventoId: string): Promise<{
        asistenciaPct: number;
        emitidas: number;
        validas: number;
        usadas: number;
        expiradas: number;
    }>;
    getEventoAccesos(user: Usuario, eventoId: string): Promise<{
        accesos: AccesoConOperadorRow[];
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
export type { AccesoConOperadorRow };
