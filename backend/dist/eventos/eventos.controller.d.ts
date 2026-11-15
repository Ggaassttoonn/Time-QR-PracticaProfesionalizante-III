import { EventosService } from './eventos.service';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Usuario } from '../common/domain.types';
export declare class EventosController {
    private readonly eventosService;
    constructor(eventosService: EventosService);
    list(user: Usuario, estado?: string): Promise<{
        eventos: import("../common/domain.types").Evento[];
    }>;
    create(user: Usuario, dto: CreateEventoDto): Promise<{
        evento: import("../common/domain.types").Evento;
    }>;
    getById(user: Usuario, id: string): Promise<{
        evento: import("../common/domain.types").Evento;
    }>;
    update(user: Usuario, id: string, dto: UpdateEventoDto): Promise<{
        evento: import("../common/domain.types").Evento | null;
    }>;
    publicar(user: Usuario, id: string): Promise<{
        evento: import("../common/domain.types").Evento | null;
    }>;
    cancelar(user: Usuario, id: string): Promise<{
        evento: import("../common/domain.types").Evento | null;
    }>;
    updateImagen(user: Usuario, id: string, file: Express.Multer.File): Promise<{
        evento: import("../common/domain.types").Evento | null;
    }>;
    updateTicketImagen(user: Usuario, id: string, file: Express.Multer.File): Promise<{
        evento: import("../common/domain.types").Evento | null;
    }>;
    remove(user: Usuario, id: string): Promise<{
        evento: import("../common/domain.types").Evento | null;
    }>;
}
