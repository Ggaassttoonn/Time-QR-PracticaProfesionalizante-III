import { OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { Repository } from 'typeorm';
import { Estacionamiento, EstacionamientoEstado, EstacionamientoZona } from '../common/domain.types';
export type EstacionamientoListFilters = {
    estado?: EstacionamientoEstado;
    search?: string;
    evento_id?: string;
};
export declare class EstacionamientosRepository implements OnModuleInit {
    private readonly pool;
    private readonly ormRepo?;
    constructor(pool: Pool, ormRepo?: Repository<Estacionamiento> | undefined);
    onModuleInit(): Promise<void>;
    private query;
    create(data: {
        evento_id: string;
        nombre: string;
        lugar: string;
        capacidad: number;
        ocupados?: number;
        precio?: number;
        estado?: EstacionamientoEstado;
        zonas?: EstacionamientoZona[];
    }): Promise<Estacionamiento>;
    findById(id: string): Promise<Estacionamiento | null>;
    findByIds(ids: string[]): Promise<Estacionamiento[]>;
    findByEventoIds(eventoIds: string[]): Promise<Estacionamiento[]>;
    list(filters?: EstacionamientoListFilters): Promise<Estacionamiento[]>;
    update(id: string, data: {
        evento_id?: string;
        nombre?: string;
        lugar?: string;
        capacidad?: number;
        ocupados?: number;
        precio?: number;
        estado?: EstacionamientoEstado;
        zonas?: EstacionamientoZona[];
    }): Promise<Estacionamiento>;
    remove(id: string): Promise<void>;
}
