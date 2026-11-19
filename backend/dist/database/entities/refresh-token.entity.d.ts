import { UsuarioEntity } from './usuario.entity';
export declare class RefreshTokenEntity {
    id: string;
    usuario_id: string;
    token_hash: string;
    revocado: boolean;
    expires_at: Date;
    created_at: Date;
    usuario?: UsuarioEntity;
    estaVigente(ahora?: Date): boolean;
}
