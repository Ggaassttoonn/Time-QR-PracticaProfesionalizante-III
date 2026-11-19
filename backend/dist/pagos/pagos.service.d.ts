import { PagosRepository } from './pagos.repository';
import { WebhookNotificacionesRepository } from './webhook-notificaciones.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { Pago, Usuario } from '../common/domain.types';
export type ProcesarTarjetaBody = {
    token?: unknown;
    payment_method_id?: unknown;
    issuer_id?: unknown;
    installments?: unknown;
    card_id?: unknown;
    guardar?: unknown;
    payer?: {
        email?: unknown;
        identification?: {
            type?: unknown;
            number?: unknown;
        };
    };
};
export type WebhookBody = {
    id?: unknown;
    type?: unknown;
    topic?: unknown;
    action?: unknown;
    resource?: unknown;
    data?: {
        id?: unknown;
    };
};
export declare class PagosService {
    private readonly pagosRepository;
    private readonly webhookNotificacionesRepository;
    private readonly eventosRepository;
    private readonly entradasRepository;
    constructor(pagosRepository: PagosRepository, webhookNotificacionesRepository: WebhookNotificacionesRepository, eventosRepository: EventosRepository, entradasRepository: EntradasRepository);
    private get accessToken();
    private get webhookSecret();
    private get publicKey();
    private get sandboxMode();
    private checkoutUrl;
    private get frontendUrl();
    private get backendUrl();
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
    procesarTarjeta(user: Usuario, pagoId: string, body: ProcesarTarjetaBody): Promise<{
        pago: Pago;
        entrada: {
            token: string;
            status: string;
        } | null;
        mpStatus: string;
        mpStatusDetail: string | null;
        tarjetaGuardada: boolean;
    }>;
    private mpJson;
    private listarTarjetasMp;
    private obtenerOCrearCustomer;
    private guardarTarjeta;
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
    iniciarPago(user: Usuario, concepto: string, referenciaId: string, titulo: string, precio: number, eventoId?: string | null): Promise<{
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
    private aprobarGratisParaAdmin;
    private confirmarPendienteAnterior;
    private iniciarGenerico;
    checkoutDineroEnCuenta(user: Usuario, pagoId: string): Promise<{
        pagoId: string;
        initPoint: string;
    }>;
    obtenerEstado(user: Usuario, pagoId: string): Promise<{
        pago: Pago;
        entrada: {
            token: string;
            status: string;
        } | null;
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
            pagos?: Pago[];
        };
        pago: Pago | null;
        reembolsoMpPendiente: boolean;
    }>;
    cancelarPago(user: Usuario, pagoId: string): Promise<{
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
            pagos?: Pago[];
        };
        pago: Pago | null;
        reembolsoMpPendiente: boolean;
    } | {
        pago: Pago;
        entrada: null;
        reembolsoMpPendiente: boolean;
    }>;
    private static readonly SAFE_MP_ID_RE;
    private isValidMpId;
    private reembolsarEnMp;
    webhook(body: WebhookBody, headers?: Record<string, string | string[] | undefined>, query?: Record<string, string | string[] | undefined>): Promise<{
        ok: boolean;
    }>;
    private procesarWebhook;
    private validarFirma;
    private headerValue;
    private queryValue;
    private obtenerPagoMp;
    private buscarPagoEnMp;
    private finalizar;
}
