import type { EstacionamientoEstado, EstacionamientoZona } from './types';
import { EventoEntity } from './evento.entity';
export declare class EstacionamientoEntity {
    id: string;
    evento_id: string | null;
    nombre: string;
    lugar: string;
    capacidad: number;
    ocupados: number;
    precio: string | number;
    estado: EstacionamientoEstado;
    zonas?: EstacionamientoZona[] | null;
    created_at: Date;
    updated_at: Date;
    evento?: EventoEntity | null;
    static fromRow(row: Partial<EstacionamientoEntity>): EstacionamientoEntity;
    lugaresDisponibles(): number;
    estaDisponible(): boolean;
    getPrecioNumerico(): number;
}
