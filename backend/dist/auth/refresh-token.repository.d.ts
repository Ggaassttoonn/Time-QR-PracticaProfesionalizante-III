import { Repository } from 'typeorm';
import { RefreshTokenEntity } from '../database/entities';
export type RefreshTokenRecord = {
    id: string;
    usuario_id: string;
    token_hash: string;
    revocado: boolean;
    expires_at: Date;
    created_at: Date;
};
export declare class RefreshTokenRepository {
    private readonly repo;
    constructor(repo: Repository<RefreshTokenEntity>);
    create(usuarioId: string, tokenHash: string, expiresAt: Date): Promise<RefreshTokenRecord>;
    findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
    revokeByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
    revokeAllForUser(usuarioId: string): Promise<void>;
}
