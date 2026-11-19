import { Repository } from 'typeorm';
import { Catering, Rol } from '../common/domain.types';
import { CateringEntity } from '../database/entities';
export declare class CateringRepository {
    private readonly repo;
    constructor(repo: Repository<CateringEntity>);
    create(evento_id: string, data: {
        categoria: string;
        nombre: string;
        descripcion?: string | null;
        precio: number;
        activo?: boolean;
        imagen_url?: string | null;
    }): Promise<Catering>;
    findById(id: string): Promise<Catering | null>;
    findByIds(ids: string[]): Promise<Catering[]>;
    listByEvento(evento_id: string, includeInactive?: boolean): Promise<Catering[]>;
    list(filters?: {
        evento_id?: string;
        categoria?: string;
        rol?: Rol;
        organizador_id?: string;
    }): Promise<Catering[]>;
    update(id: string, data: {
        categoria?: string;
        nombre?: string;
        descripcion?: string | null;
        precio?: number;
        activo?: boolean;
        imagen_url?: string | null;
    }): Promise<Catering>;
    remove(id: string): Promise<void>;
}
