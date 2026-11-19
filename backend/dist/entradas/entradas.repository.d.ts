import { DataSource, EntityManager, Repository } from 'typeorm';
import { Entrada, EntradaStatus } from '../common/domain.types';
import { EntradaEntity } from '../database/entities';
export type ResumenEntradas = {
    emitidas: number;
    validas: number;
    usadas: number;
    expiradas: number;
};
export declare class EntradasRepository {
    private readonly repo;
    private readonly dataSource;
    constructor(repo: Repository<EntradaEntity>, dataSource: DataSource);
    create(evento_id: string, titular_id: string, ttlHours?: number): Promise<Entrada>;
    crearConClient(em: EntityManager, evento_id: string, titular_id: string, ttlHours?: number): Promise<Entrada>;
    findByToken(token: string): Promise<Entrada | null>;
    findById(id: string): Promise<Entrada | null>;
    list(filters?: {
        evento_id?: string;
        titular_id?: string;
        organizador_id?: string;
        status?: EntradaStatus;
    }): Promise<Entrada[]>;
    listConEventoByTitular(titularId: string): Promise<Entrada[]>;
    countByEvento(evento_id: string): Promise<ResumenEntradas>;
    resumenGlobal(): Promise<ResumenEntradas>;
    private resumen;
    marcarUsada(id: string, operador_id: string): Promise<{
        entrada: Entrada;
        yaEstabaUsada: boolean;
    }>;
    cancelar(id: string): Promise<Entrada>;
    cancelarConClient(em: EntityManager, id: string): Promise<Entrada>;
    expirar(id: string, operador_id: string): Promise<{
        entrada: Entrada;
        yaEstabaUsada: boolean;
    }>;
    private bloquear;
    private actualizarYDevolver;
    private registrarAcceso;
}
