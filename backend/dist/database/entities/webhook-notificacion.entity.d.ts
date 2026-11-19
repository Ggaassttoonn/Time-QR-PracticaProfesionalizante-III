export declare class WebhookNotificacionEntity {
    id: string;
    tipo: string | null;
    payment_id: string | null;
    payload: unknown;
    estado: string;
    created_at: Date;
    processed_at: Date | null;
}
