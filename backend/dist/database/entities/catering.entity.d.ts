import { EventoEntity } from './evento.entity';
export declare class CateringEntity {
    id: string;
    evento_id: string;
    categoria: string;
    nombre: string;
    descripcion: string | null;
    precio: string | number;
    imagen_url?: string | null;
    activo: boolean;
    created_at: Date;
    updated_at: Date;
    evento?: EventoEntity;
    static fromRow(row: Partial<CateringEntity>): CateringEntity;
    estaDisponible(): boolean;
    getPrecioNumerico(): number;
}
