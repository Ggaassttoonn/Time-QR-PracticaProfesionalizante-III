import { Repository } from 'typeorm';
import { SesionQr } from '../common/domain.types';
import { SesionQrEntity } from '../database/entities';
export declare class QrLoginRepository {
    private readonly repo;
    constructor(repo: Repository<SesionQrEntity>);
    create(): Promise<SesionQr>;
    findById(id: string): Promise<SesionQr | null>;
    approve(id: string, token: string, usuario_id: string): Promise<SesionQr | null>;
    consumeApproved(id: string, token: string): Promise<SesionQr | null>;
}
