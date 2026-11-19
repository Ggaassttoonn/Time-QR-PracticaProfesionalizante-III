import { PagosService, ProcesarTarjetaBody, WebhookBody } from './pagos.service';
import { Usuario } from '../common/domain.types';
export declare class PagosController {
    private readonly pagosService;
    constructor(pagosService: PagosService);
    iniciar(user: Usuario, eventoId: string): Promise<{
        pagoId: string;
        preferenceId: string;
        initPoint: string;
        gratis: boolean;
    } | {
        pagoId: string;
        preferenceId: string;
        initPoint: string;
        monto?: undefined;
        publicKey?: undefined;
    } | {
        pagoId: string;
        preferenceId: string;
        initPoint: string;
        monto: number;
        publicKey: string | null;
    }>;
    listarTarjetas(user: Usuario): Promise<{
        tarjetas: {
            id: string;
            ultimos4: string;
            marca: string;
            tipo: string | null;
            logo: string | null;
            vencimiento: string | null;
            codigoLargo: number;
        }[];
    }>;
    eliminarTarjeta(user: Usuario, cardId: string): Promise<{
        ok: boolean;
    }>;
    obtenerEstado(user: Usuario, id: string): Promise<{
        pago: import("../common/domain.types").Pago;
        entrada: {
            token: string;
            status: string;
        } | null;
    }>;
    procesarTarjeta(user: Usuario, id: string, body: ProcesarTarjetaBody): Promise<{
        pago: import("../common/domain.types").Pago;
        entrada: {
            token: string;
            status: string;
        } | null;
        mpStatus: string;
        mpStatusDetail: string | null;
        tarjetaGuardada: boolean;
    }>;
    checkoutDineroEnCuenta(user: Usuario, id: string): Promise<{
        pagoId: string;
        initPoint: string;
    }>;
    cancelarEntrada(user: Usuario, token: string): Promise<{
        entrada: {
            eventName: string;
            id: string;
            token: string;
            evento_id: string;
            titular_id: string;
            status: import("../common/domain.types").EntradaStatus;
            created_at: Date;
            expires_at: Date;
            used_at: Date | null;
            evento?: import("../common/domain.types").Evento;
            titular?: Usuario;
            accesos?: import("../common/domain.types").Acceso[];
            pagos?: import("../common/domain.types").Pago[];
        };
        pago: import("../common/domain.types").Pago | null;
        reembolsoMpPendiente: boolean;
    }>;
    cancelarPago(user: Usuario, id: string): Promise<{
        entrada: {
            eventName: string;
            id: string;
            token: string;
            evento_id: string;
            titular_id: string;
            status: import("../common/domain.types").EntradaStatus;
            created_at: Date;
            expires_at: Date;
            used_at: Date | null;
            evento?: import("../common/domain.types").Evento;
            titular?: Usuario;
            accesos?: import("../common/domain.types").Acceso[];
            pagos?: import("../common/domain.types").Pago[];
        };
        pago: import("../common/domain.types").Pago | null;
        reembolsoMpPendiente: boolean;
    } | {
        pago: import("../common/domain.types").Pago;
        entrada: null;
        reembolsoMpPendiente: boolean;
    }>;
    webhook(body: WebhookBody, headers: Record<string, string>, query: Record<string, string>): Promise<{
        ok: boolean;
    }>;
}
