import { Repository } from 'typeorm';
import { WebhookNotificacionEntity } from '../database/entities';
export declare class WebhookNotificacionesRepository {
    private readonly repo;
    constructor(repo: Repository<WebhookNotificacionEntity>);
    registrar(input: {
        tipo?: string;
        paymentId?: string;
        payload: unknown;
    }): Promise<void>;
    marcarProcesada(paymentId: string): Promise<void>;
}
