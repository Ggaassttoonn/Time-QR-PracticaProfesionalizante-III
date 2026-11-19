import { Repository } from 'typeorm';
import { Evento, EventoEstado, Rol } from '../common/domain.types';
import { EventoEntity } from '../database/entities';
export type CreateEventoInput = {
    organizador_id: string;
    nombre: string;
    descripcion?: string | null;
    lugar: string;
    direccion?: string | null;
    fecha_hora: Date;
    entradas_disponibles: number;
    aforo?: number;
    imagen_url?: string | null;
    ticket_imagen_url?: string | null;
    precio?: number;
    tiene_catering?: boolean;
    tiene_estacionamiento?: boolean;
};
export type UpdateEventoInput = Partial<Omit<CreateEventoInput, 'organizador_id'>>;
export declare class EventosRepository {
    private readonly repo;
    constructor(repo: Repository<EventoEntity>);
    create(input: CreateEventoInput): Promise<Evento>;
    findById(id: string): Promise<Evento | null>;
    list(filters?: {
        organizador_id?: string;
        rol?: Rol;
        estado?: EventoEstado;
    }): Promise<Evento[]>;
    update(id: string, input: UpdateEventoInput): Promise<Evento | null>;
    updateEstado(id: string, estado: EventoEstado): Promise<Evento | null>;
    remove(id: string): Promise<Evento | null>;
    conteoGlobal(): Promise<{
        total: number;
        activos: number;
    }>;
    countEntradas(eventoId: string): Promise<number>;
}
