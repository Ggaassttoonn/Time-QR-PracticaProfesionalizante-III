import type { SesionQrStatus } from './types';
import { UsuarioEntity } from './usuario.entity';
export declare class SesionQrEntity {
    id: string;
    token: string;
    usuario_id: string | null;
    status: SesionQrStatus;
    created_at: Date;
    expires_at: Date;
    usuario?: UsuarioEntity | null;
    static fromRow(row: Partial<SesionQrEntity>): SesionQrEntity;
    estaExpirada(ahora?: Date): boolean;
    estaAprobada(): boolean;
}
