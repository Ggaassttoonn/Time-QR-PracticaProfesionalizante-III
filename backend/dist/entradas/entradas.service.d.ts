import { EntradasRepository } from './entradas.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { QrService } from '../qr/qr.service';
import { Usuario, EntradaStatus } from '../common/domain.types';
export declare class EntradasService {
    private readonly entradasRepository;
    private readonly eventosRepository;
    private readonly qrService;
    constructor(entradasRepository: EntradasRepository, eventosRepository: EventosRepository, qrService?: QrService);
    create(user: Usuario, eventoId: string): Promise<import("../common/domain.types").Entrada>;
    list(user: Usuario, eventoId?: string, status?: EntradaStatus): Promise<{
        entradas: import("../common/domain.types").Entrada[];
        stats: {
            emitidas: number;
            validas: number;
            usadas: number;
            expiradas: number;
        } | null;
    }>;
    findByToken(token: string): Promise<{
        eventName: string;
        eventLugar: string;
        eventDireccion: string;
        id: string;
        token: string;
        evento_id: string;
        titular_id: string;
        status: EntradaStatus;
        created_at: Date;
        expires_at: Date;
        used_at: Date | null;
        evento?: import("../common/domain.types").Evento;
        titular?: Usuario;
        accesos?: import("../common/domain.types").Acceso[];
        pagos?: import("../common/domain.types").Pago[];
    }>;
    usar(user: Usuario, token: string): Promise<{
        eventName: string;
        eventLugar: string;
        eventDireccion: string;
        id: string;
        token: string;
        evento_id: string;
        titular_id: string;
        status: EntradaStatus;
        created_at: Date;
        expires_at: Date;
        used_at: Date | null;
        evento?: import("../common/domain.types").Evento;
        titular?: Usuario;
        accesos?: import("../common/domain.types").Acceso[];
        pagos?: import("../common/domain.types").Pago[];
    }>;
    expirar(user: Usuario, token: string): Promise<{
        eventName: string;
        eventLugar: string;
        eventDireccion: string;
        id: string;
        token: string;
        evento_id: string;
        titular_id: string;
        status: EntradaStatus;
        created_at: Date;
        expires_at: Date;
        used_at: Date | null;
        evento?: import("../common/domain.types").Evento;
        titular?: Usuario;
        accesos?: import("../common/domain.types").Acceso[];
        pagos?: import("../common/domain.types").Pago[];
    }>;
    generarQr(token: string, origin: string): Promise<{
        entrada: {
            eventName: string;
            eventLugar: string;
            eventDireccion: string;
            id: string;
            token: string;
            evento_id: string;
            titular_id: string;
            status: EntradaStatus;
            created_at: Date;
            expires_at: Date;
            used_at: Date | null;
            evento?: import("../common/domain.types").Evento;
            titular?: Usuario;
            accesos?: import("../common/domain.types").Acceso[];
            pagos?: import("../common/domain.types").Pago[];
        };
        token: string;
        status: EntradaStatus;
        eventName: string;
        url: string;
        qrDataUrl: string;
        svg: string;
    }>;
    generarQrBuffer(token: string, origin: string): Promise<Buffer>;
}
