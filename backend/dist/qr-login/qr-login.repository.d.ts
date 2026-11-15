import { Pool } from 'pg';
import { SesionQr } from '../common/domain.types';
export declare class QrLoginRepository {
    private readonly pool;
    constructor(pool: Pool);
    private query;
    create(): Promise<SesionQr>;
    findById(id: string): Promise<SesionQr | null>;
    approve(id: string, token: string, usuario_id: string): Promise<SesionQr | null>;
    consumeApproved(id: string, token: string): Promise<SesionQr | null>;
}
