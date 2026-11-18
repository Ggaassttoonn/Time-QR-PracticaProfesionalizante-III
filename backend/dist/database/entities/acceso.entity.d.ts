import type { AccesoResultado } from './types';
import { EntradaEntity } from './entrada.entity';
import { EventoEntity } from './evento.entity';
import { UsuarioEntity } from './usuario.entity';
export declare class AccesoEntity {
    id: string;
    entrada_id: string;
    evento_id: string;
    operador_id: string;
    resultado: AccesoResultado;
    detalle: string | null;
    created_at: Date;
    entrada?: EntradaEntity;
    evento?: EventoEntity;
    operador?: UsuarioEntity;
    static fromRow(row: Partial<AccesoEntity>): AccesoEntity;
    fueAceptado(): boolean;
}
