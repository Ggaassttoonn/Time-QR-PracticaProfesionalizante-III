import { Pool } from 'pg';
export type TokenRecuperacion = {
    id: string;
    usuario_id: string;
    token: string;
    usado: boolean;
    expires_at: Date;
    created_at: Date;
};
export declare class PasswordResetRepository {
    private readonly pool;
    constructor(pool: Pool);
    private query;
    create(usuarioId: string, token: string, expiresAt: Date): Promise<TokenRecuperacion>;
    findByToken(token: string): Promise<TokenRecuperacion | null>;
    markUsed(token: string): Promise<TokenRecuperacion | null>;
    invalidateForUser(usuarioId: string): Promise<void>;
}
