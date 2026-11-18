import type { EntradaStatus } from './types';
import { EventoEntity } from './evento.entity';
import { UsuarioEntity } from './usuario.entity';
import { AccesoEntity } from './acceso.entity';
import { PagoEntity } from './pago.entity';
export declare class EntradaEntity {
    id: string;
    token: string;
    evento_id: string;
    titular_id: string;
    status: EntradaStatus;
    created_at: Date;
    expires_at: Date;
    used_at: Date | null;
    evento?: EventoEntity;
    titular?: UsuarioEntity;
    accesos?: AccesoEntity[];
    pagos?: PagoEntity[];
    static fromRow(row: Partial<EntradaEntity>): EntradaEntity;
    estaExpirada(ahora?: Date): boolean;
    estaVigente(ahora?: Date): boolean;
    fueUsada(): boolean;
    estaCancelada(): boolean;
    esMostrableEnBilletera(): boolean;
    perteneceA(usuarioId: string): boolean;
}
