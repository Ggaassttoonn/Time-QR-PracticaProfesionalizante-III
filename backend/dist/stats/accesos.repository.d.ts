import { Repository } from 'typeorm';
import { AccesoEntity } from '../database/entities';
export type AccesoConOperadorRow = {
    id: string;
    entrada_id: string;
    evento_id: string;
    operador_id: string;
    operador_email: string | null;
    resultado: AccesoEntity['resultado'];
    detalle: string | null;
    created_at: Date;
};
export declare class AccesosRepository {
    private readonly repo;
    constructor(repo: Repository<AccesoEntity>);
    listarPorEvento(eventoId: string): Promise<AccesoConOperadorRow[]>;
}
