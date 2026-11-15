import { EventosRepository } from './eventos.repository';
import { Usuario, EventoEstado } from '../common/domain.types';
export declare class EventosService {
    private readonly eventosRepository;
    constructor(eventosRepository: EventosRepository);
    list(user: Usuario, estado?: EventoEstado): Promise<import("../common/domain.types").Evento[]>;
    create(user: Usuario, dto: {
        nombre: string;
        descripcion?: string;
        lugar: string;
        direccion?: string;
        fecha_hora: string;
        entradas_disponibles?: number;
        aforo?: number;
        imagen_url?: string;
        precio?: number;
        tiene_catering?: boolean;
        tiene_estacionamiento?: boolean;
    }): Promise<import("../common/domain.types").Evento>;
    getById(user: Usuario, id: string): Promise<import("../common/domain.types").Evento>;
    update(user: Usuario, id: string, dto: {
        nombre?: string;
        descripcion?: string;
        lugar?: string;
        direccion?: string;
        fecha_hora?: string;
        entradas_disponibles?: number;
        aforo?: number;
        imagen_url?: string;
        ticket_imagen_url?: string;
        precio?: number;
        tiene_catering?: boolean;
        tiene_estacionamiento?: boolean;
    }): Promise<import("../common/domain.types").Evento | null>;
    publicar(user: Usuario, id: string): Promise<import("../common/domain.types").Evento | null>;
    cancelar(user: Usuario, id: string): Promise<import("../common/domain.types").Evento | null>;
    updateImagen(user: Usuario, id: string, imagenUrl: string): Promise<import("../common/domain.types").Evento | null>;
    updateTicketImagen(user: Usuario, id: string, imagenUrl: string): Promise<import("../common/domain.types").Evento | null>;
    remove(user: Usuario, id: string): Promise<import("../common/domain.types").Evento | null>;
    private getByIdForManagement;
}
