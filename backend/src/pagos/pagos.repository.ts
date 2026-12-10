// =============================================================================
// ARCHIVO: backend/src/pagos/pagos.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "pagos".
// Registra transacciones, actualiza estados de Mercado Pago, reembolsos y consumo.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Pago, PagoEstado } from '../common/domain.types';
import { PagoEntity, UsuarioEntity } from '../database/entities';
import { primeraFila, filaDevuelta } from '../database/raw-rows';

@Injectable()
export class PagosRepository {
  constructor(
    @InjectRepository(PagoEntity)
    private readonly repo: Repository<PagoEntity>,
    @InjectRepository(UsuarioEntity)
    private readonly usuarios: Repository<UsuarioEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async create(input: {
    concepto: string;
    referencia_id: string;
    evento_id?: string | null;
    usuario_id: string;
    monto: number;
  }): Promise<Pago> {
    const pago = this.repo.create({
      concepto: input.concepto,
      referencia_id: input.referencia_id,
      evento_id: input.evento_id ?? null,
      usuario_id: input.usuario_id,
      monto: input.monto,
    });
    return this.repo.save(pago);
  }

  async findById(id: string): Promise<Pago | null> {
    return this.repo.findOne({ where: { id } });
  }

  /** Id del customer de Mercado Pago donde viven las tarjetas guardadas. */
  async getMpCustomerId(usuarioId: string): Promise<string | null> {
    const usuario = await this.usuarios.findOne({
      where: { id: usuarioId },
      select: { id: true, mp_customer_id: true },
    });
    return usuario?.mp_customer_id ?? null;
  }

  async setMpCustomerId(usuarioId: string, customerId: string): Promise<void> {
    await this.usuarios.update(
      { id: usuarioId },
      { mp_customer_id: customerId },
    );
  }

  async setPreference(id: string, mpPreferenceId: string): Promise<Pago> {
    await this.repo.update({ id }, { mp_preference_id: mpPreferenceId });
    return (await this.findById(id)) as Pago;
  }

  async marcarAprobado(
    id: string,
    entradaId: string | null,
    mpPaymentId: string | null,
  ): Promise<Pago> {
    return this.marcarAprobadoConClient(
      this.repo.manager,
      id,
      entradaId,
      mpPaymentId,
    );
  }

  async marcarRechazado(
    id: string,
    mpPaymentId: string | null,
    detalle: string | null,
  ): Promise<Pago> {
    return this.marcarRechazadoConClient(
      this.repo.manager,
      id,
      mpPaymentId,
      detalle,
    );
  }

  async findByMpPaymentId(mpPaymentId: string): Promise<Pago | null> {
    return this.repo.findOne({ where: { mp_payment_id: mpPaymentId } });
  }

  async listAprobadosByUsuario(usuarioId: string): Promise<Pago[]> {
    return this.repo.find({
      where: { usuario_id: usuarioId, estado: 'aprobado' },
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Carga los pagos aprobados del usuario junto con sus relaciones navegables
   * (entrada -> evento y evento directo) en una sola consulta combinada,
   * evitando consultas N+1 en la billetera.
   */
  async listAprobadosByUsuarioConRelaciones(
    usuarioId: string,
  ): Promise<Pago[]> {
    return this.repo
      .createQueryBuilder('pago')
      .leftJoinAndSelect('pago.entrada', 'entrada')
      .leftJoinAndSelect('entrada.evento', 'entradaEvento')
      .leftJoinAndSelect('pago.evento', 'evento')
      .where('pago.usuario_id = :usuarioId', { usuarioId })
      .andWhere('pago.estado = :estado', { estado: 'aprobado' })
      .orderBy('pago.created_at', 'DESC')
      .getMany();
  }

  async findByEntradaId(entradaId: string): Promise<Pago | null> {
    return this.repo.findOne({
      where: { entrada_id: entradaId, estado: 'aprobado' },
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Marca un pago como "usado" (ej: un lugar de estacionamiento validado en
   * puerta) para que deje de aparecer en la billetera del comprador.
   */
  async marcarUsado(id: string): Promise<Pago | null> {
    const resultado = await this.repo
      .createQueryBuilder()
      .update(PagoEntity)
      .set({ usado_at: () => 'NOW()' })
      .where("id = :id AND estado = 'aprobado' AND usado_at IS NULL", { id })
      .returning('*')
      .execute();
    return primeraFila<PagoEntity>(resultado);
  }

  async findLatestByUsuarioYReferencia(
    usuarioId: string,
    concepto: string,
    referenciaId: string,
  ): Promise<Pago | null> {
    return this.repo.findOne({
      where: {
        usuario_id: usuarioId,
        concepto,
        referencia_id: referenciaId,
      },
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Corre `fn` dentro de una transaccion propia, para confirmar un pago
   * (y emitir su entrada) de forma atomica ante notificaciones concurrentes
   * del webhook de Mercado Pago.
   */
  async transaction<T>(fn: (em: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(fn);
  }

  async lockPendienteConClient(
    em: EntityManager,
    id: string,
  ): Promise<Pago | null> {
    return em.findOne(PagoEntity, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async marcarAprobadoConClient(
    em: EntityManager,
    id: string,
    entradaId: string | null,
    mpPaymentId: string | null,
  ): Promise<Pago> {
    const resultado = await em
      .createQueryBuilder()
      .update(PagoEntity)
      .set({
        estado: 'aprobado',
        entrada_id: entradaId,
        mp_payment_id: mpPaymentId,
        detalle: null,
      })
      .where("id = :id AND estado = 'pendiente'", { id })
      .returning('*')
      .execute();
    return filaDevuelta<PagoEntity>(resultado);
  }

  async bloquearAprobadoConClient(
    em: EntityManager,
    id: string,
  ): Promise<Pago | null> {
    return em.findOne(PagoEntity, {
      where: { id, estado: 'aprobado' },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async marcarReembolsadoConClient(
    em: EntityManager,
    id: string,
    mpRefundId: string | null,
  ): Promise<Pago> {
    const resultado = await em
      .createQueryBuilder()
      .update(PagoEntity)
      .set({
        estado: 'reembolsado',
        mp_refund_id: mpRefundId,
        reembolsado_at: () => 'NOW()',
      })
      .where('id = :id', { id })
      .returning('*')
      .execute();
    return filaDevuelta<PagoEntity>(resultado);
  }

  async marcarRechazadoConClient(
    em: EntityManager,
    id: string,
    mpPaymentId: string | null,
    detalle: string | null,
  ): Promise<Pago> {
    const resultado = await em
      .createQueryBuilder()
      .update(PagoEntity)
      .set({ estado: 'rechazado', mp_payment_id: mpPaymentId, detalle })
      .where("id = :id AND estado = 'pendiente'", { id })
      .returning('*')
      .execute();
    return filaDevuelta<PagoEntity>(resultado);
  }
}

export type { PagoEstado };
