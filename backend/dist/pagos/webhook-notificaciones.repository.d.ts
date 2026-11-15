import { Pool } from 'pg';
export declare class WebhookNotificacionesRepository {
    private readonly pool;
    constructor(pool: Pool);
    registrar(input: {
        tipo?: string;
        paymentId?: string;
        payload: unknown;
    }): Promise<void>;
    marcarProcesada(paymentId: string): Promise<void>;
}
