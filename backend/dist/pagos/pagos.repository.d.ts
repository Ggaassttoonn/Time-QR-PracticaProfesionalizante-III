import { Pool, PoolClient } from 'pg';
import { Repository } from 'typeorm';
import { Pago, PagoEstado } from '../common/domain.types';
export declare class PagosRepository {
    private readonly pool;
    private readonly ormRepo?;
    constructor(pool: Pool, ormRepo?: Repository<Pago> | undefined);
    private query;
    create(input: {
        concepto: string;
        referencia_id: string;
        evento_id?: string | null;
        usuario_id: string;
        monto: number;
    }): Promise<Pago>;
    findById(id: string): Promise<Pago | null>;
    getMpCustomerId(usuarioId: string): Promise<string | null>;
    setMpCustomerId(usuarioId: string, customerId: string): Promise<void>;
    setPreference(id: string, mpPreferenceId: string): Promise<Pago>;
    marcarAprobado(id: string, entradaId: string | null, mpPaymentId: string | null): Promise<Pago>;
    marcarRechazado(id: string, mpPaymentId: string | null, detalle: string | null): Promise<Pago>;
    findByMpPaymentId(mpPaymentId: string): Promise<Pago | null>;
    listAprobadosByUsuario(usuarioId: string): Promise<Pago[]>;
    listAprobadosByUsuarioConRelaciones(usuarioId: string): Promise<Pago[]>;
    findByEntradaId(entradaId: string): Promise<Pago | null>;
    marcarUsado(id: string): Promise<Pago | null>;
    findLatestByUsuarioYReferencia(usuarioId: string, concepto: string, referenciaId: string): Promise<Pago | null>;
    transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
    lockPendienteConClient(client: PoolClient, id: string): Promise<Pago | null>;
    marcarAprobadoConClient(client: PoolClient, id: string, entradaId: string | null, mpPaymentId: string | null): Promise<Pago>;
    marcarRechazadoConClient(client: PoolClient, id: string, mpPaymentId: string | null, detalle: string | null): Promise<Pago>;
}
export type { PagoEstado };
