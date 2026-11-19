import { DataSource, EntityManager, Repository } from 'typeorm';
import { Pago, PagoEstado } from '../common/domain.types';
import { PagoEntity, UsuarioEntity } from '../database/entities';
export declare class PagosRepository {
    private readonly repo;
    private readonly usuarios;
    private readonly dataSource;
    constructor(repo: Repository<PagoEntity>, usuarios: Repository<UsuarioEntity>, dataSource: DataSource);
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
    transaction<T>(fn: (em: EntityManager) => Promise<T>): Promise<T>;
    lockPendienteConClient(em: EntityManager, id: string): Promise<Pago | null>;
    marcarAprobadoConClient(em: EntityManager, id: string, entradaId: string | null, mpPaymentId: string | null): Promise<Pago>;
    bloquearAprobadoConClient(em: EntityManager, id: string): Promise<Pago | null>;
    marcarReembolsadoConClient(em: EntityManager, id: string, mpRefundId: string | null): Promise<Pago>;
    marcarRechazadoConClient(em: EntityManager, id: string, mpPaymentId: string | null, detalle: string | null): Promise<Pago>;
}
export type { PagoEstado };
