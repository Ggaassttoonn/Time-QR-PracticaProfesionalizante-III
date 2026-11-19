import { UsuarioEntity } from './usuario.entity';
export declare class TokenRecuperacionEntity {
    id: string;
    usuario_id: string;
    token: string;
    usado: boolean;
    expires_at: Date;
    created_at: Date;
    usuario?: UsuarioEntity;
    puedeUsarse(ahora?: Date): boolean;
}
