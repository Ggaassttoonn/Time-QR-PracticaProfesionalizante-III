import { Repository } from 'typeorm';
import { TokenRecuperacionEntity } from '../database/entities';
export type TokenRecuperacion = {
    id: string;
    usuario_id: string;
    token: string;
    usado: boolean;
    expires_at: Date;
    created_at: Date;
};
export declare class PasswordResetRepository {
    private readonly repo;
    constructor(repo: Repository<TokenRecuperacionEntity>);
    create(usuarioId: string, token: string, expiresAt: Date): Promise<TokenRecuperacion>;
    findByToken(token: string): Promise<TokenRecuperacionEntity | null>;
    markUsed(token: string): Promise<TokenRecuperacion | null>;
    invalidateForUser(usuarioId: string): Promise<void>;
}
