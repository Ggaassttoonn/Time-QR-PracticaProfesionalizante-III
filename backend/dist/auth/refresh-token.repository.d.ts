import { OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
export type RefreshTokenRecord = {
    id: string;
    usuario_id: string;
    token_hash: string;
    revocado: boolean;
    expires_at: Date;
    created_at: Date;
};
export declare class RefreshTokenRepository implements OnModuleInit {
    private readonly pool;
    constructor(pool: Pool);
    onModuleInit(): Promise<void>;
    private query;
    create(usuarioId: string, tokenHash: string, expiresAt: Date): Promise<RefreshTokenRecord>;
    findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
    revokeByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
    revokeAllForUser(usuarioId: string): Promise<void>;
}
