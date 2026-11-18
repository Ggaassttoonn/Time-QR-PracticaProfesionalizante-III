import { Pool, PoolClient } from 'pg';
import { Repository } from 'typeorm';
import { Entrada, EntradaStatus } from '../common/domain.types';
export declare class EntradasRepository {
    private readonly pool;
    private readonly ormRepo?;
    constructor(pool: Pool, ormRepo?: Repository<Entrada> | undefined);
    private query;
    create(evento_id: string, titular_id: string, ttlHours?: number): Promise<Entrada>;
    crearConClient(client: PoolClient, evento_id: string, titular_id: string, ttlHours?: number): Promise<Entrada>;
    findByToken(token: string): Promise<Entrada | null>;
    findById(id: string): Promise<Entrada | null>;
    list(filters?: {
        evento_id?: string;
        titular_id?: string;
        organizador_id?: string;
        status?: EntradaStatus;
    }): Promise<Entrada[]>;
    listConEventoByTitular(titularId: string): Promise<Entrada[]>;
    countByEvento(evento_id: string): Promise<{
        emitidas: number;
        validas: number;
        usadas: number;
        expiradas: number;
    }>;
    marcarUsada(id: string, operador_id: string): Promise<{
        entrada: Entrada;
        yaEstabaUsada: boolean;
    }>;
    cancelar(id: string): Promise<Entrada>;
    cancelarConClient(client: PoolClient, id: string): Promise<Entrada>;
    expirar(id: string, operador_id: string): Promise<{
        entrada: Entrada;
        yaEstabaUsada: boolean;
    }>;
}
