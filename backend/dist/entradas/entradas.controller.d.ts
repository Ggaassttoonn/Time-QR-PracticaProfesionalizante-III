import { Request, Response } from 'express';
import { EntradasService } from './entradas.service';
import { Usuario, EntradaStatus } from '../common/domain.types';
export declare class EntradasController {
    private readonly entradasService;
    constructor(entradasService: EntradasService);
    create(user: Usuario, eventoId: string): Promise<{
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
    }>;
    list(user: Usuario, eventoId?: string, status?: string): Promise<{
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
    getQr(token: string, format: string | undefined, req: Request, res: Response): Promise<{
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
    } | undefined>;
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
}
