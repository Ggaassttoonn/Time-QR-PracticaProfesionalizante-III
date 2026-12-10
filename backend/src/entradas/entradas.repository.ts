// =============================================================================
// ARCHIVO: backend/src/entradas/entradas.repository.ts
// FUNCION: Repositorio TypeORM de las tablas "entradas" y "accesos".
// Maneja emision con bloqueo pesimista FOR UPDATE (control de aforo), consulta,
// validacion idempotente en puerta, expiracion, cancelacion y metricas.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { Entrada, EntradaStatus } from '../common/domain.types';
import {
  AccesoEntity,
  EntradaEntity,
  EventoEntity,
  PagoEntity,
} from '../database/entities';
import { filaDevuelta } from '../database/raw-rows';

/** Conteos de entradas por estado de un evento. */
export type ResumenEntradas = {
  emitidas: number;
  validas: number;
  usadas: number;
  expiradas: number;
};

@Injectable()
export class EntradasRepository {
  constructor(
    @InjectRepository(EntradaEntity)
    private readonly repo: Repository<EntradaEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    evento_id: string,
    titular_id: string,
    ttlHours = 24,
  ): Promise<Entrada> {
    return this.dataSource.transaction((em) =>
      this.crearConClient(em, evento_id, titular_id, ttlHours),
    );
  }

  /**
   * Igual que `create`, pero dentro de una transaccion ya abierta por el
   * llamador (p. ej. PagosService al confirmar un pago), para que el alta de la
   * entrada y el cambio de estado del pago sean atomicos entre si.
   */
  async crearConClient(
    em: EntityManager,
    evento_id: string,
    titular_id: string,
    ttlHours = 24,
  ): Promise<Entrada> {
    const evento = await em.findOne(EventoEntity, {
      where: { id: evento_id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!evento) {
      throw new Error('EVENTO_NO_ENCONTRADO');
    }
    if (evento.estado !== 'publicado') {
      throw new Error('EVENTO_NO_PUBLICADO');
    }
    if ((evento.entradas_disponibles ?? 0) <= 0) {
      throw new Error('AFORO_COMPLETO');
    }

    await em.update(
      EventoEntity,
      { id: evento_id },
      { entradas_disponibles: () => 'entradas_disponibles - 1' },
    );

    // ttlHours es numerico: el intervalo no admite parametros en este punto.
    const horas = Math.trunc(Number(ttlHours));
    const resultado = await em
      .createQueryBuilder()
      .insert()
      .into(EntradaEntity)
      .values({
        token: () => 'gen_random_uuid()',
        evento_id,
        titular_id,
        expires_at: () => `NOW() + interval '${horas} hours'`,
      })
      .returning('*')
      .execute();
    return filaDevuelta<EntradaEntity>(resultado);
  }

  async findByToken(token: string): Promise<Entrada | null> {
    return this.repo.findOne({ where: { token } });
  }

  async findById(id: string): Promise<Entrada | null> {
    return this.repo.findOne({ where: { id } });
  }

  async list(
    filters: {
      evento_id?: string;
      titular_id?: string;
      organizador_id?: string;
      status?: EntradaStatus;
    } = {},
  ): Promise<Entrada[]> {
    const qb = this.repo
      .createQueryBuilder('entrada')
      .orderBy('entrada.created_at', 'DESC');

    if (filters.evento_id) {
      qb.andWhere('entrada.evento_id = :eventoId', {
        eventoId: filters.evento_id,
      });
    }
    if (filters.organizador_id) {
      qb.andWhere(
        'entrada.evento_id IN (SELECT id FROM eventos WHERE organizador_id = :organizadorId)',
        { organizadorId: filters.organizador_id },
      );
    }
    if (filters.titular_id) {
      qb.andWhere('entrada.titular_id = :titularId', {
        titularId: filters.titular_id,
      });
    }
    if (filters.status) {
      qb.andWhere('entrada.status = :status', { status: filters.status });
    }

    return qb.getMany();
  }

  /**
   * Lista las entradas del titular cargando su relacion `evento` en una sola
   * consulta combinada (sin N+1).
   */
  async listConEventoByTitular(titularId: string): Promise<Entrada[]> {
    return this.repo
      .createQueryBuilder('entrada')
      .leftJoinAndSelect('entrada.evento', 'evento')
      .where('entrada.titular_id = :titularId', { titularId })
      .orderBy('entrada.created_at', 'DESC')
      .getMany();
  }

  async countByEvento(evento_id: string): Promise<ResumenEntradas> {
    return this.resumen((qb) =>
      qb.where('entrada.evento_id = :evento_id', { evento_id }),
    );
  }

  /** Conteos de entradas de todos los eventos (metricas globales). */
  async resumenGlobal(): Promise<ResumenEntradas> {
    return this.resumen(() => undefined);
  }

  private async resumen(
    filtro: (qb: SelectQueryBuilder<EntradaEntity>) => unknown,
  ): Promise<ResumenEntradas> {
    const qb = this.repo
      .createQueryBuilder('entrada')
      .select('COUNT(*)::int', 'emitidas')
      .addSelect(
        "COUNT(*) FILTER (WHERE entrada.status = 'valida')::int",
        'validas',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE entrada.status = 'usada')::int",
        'usadas',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE entrada.status = 'expirada')::int",
        'expiradas',
      );
    filtro(qb);
    const fila = await qb.getRawOne<ResumenEntradas>();
    return fila as ResumenEntradas;
  }

  async marcarUsada(
    id: string,
    operador_id: string,
  ): Promise<{ entrada: Entrada; yaEstabaUsada: boolean }> {
    return this.dataSource.transaction(async (em) => {
      const entrada = await this.bloquear(em, id);

      if (entrada.status === 'usada') {
        await this.registrarAcceso(
          em,
          entrada,
          operador_id,
          'usada',
          'La entrada ya habia sido usada',
        );
        return { entrada, yaEstabaUsada: true };
      }

      if (entrada.status === 'cancelada') {
        await this.registrarAcceso(
          em,
          entrada,
          operador_id,
          'rechazada',
          'La entrada esta cancelada',
        );
        return { entrada, yaEstabaUsada: false };
      }

      if (
        entrada.status === 'expirada' ||
        new Date() > new Date(entrada.expires_at)
      ) {
        if (entrada.status !== 'expirada') {
          await em.update(EntradaEntity, { id }, { status: 'expirada' });
          entrada.status = 'expirada';
        }
        await this.registrarAcceso(
          em,
          entrada,
          operador_id,
          'expirada',
          'La entrada esta expirada',
        );
        return { entrada, yaEstabaUsada: false };
      }

      const updated = await this.actualizarYDevolver(em, id, {
        status: 'usada',
        used_at: () => 'NOW()',
      });

      // Al validar la entrada del titular en el evento, se marcan como usados
      // todos sus consumos/compras aprobados de ese mismo evento (catering,
      // estacionamiento, etc.) para que sus QR desaparezcan de la billetera.
      await em
        .createQueryBuilder()
        .update(PagoEntity)
        .set({ usado_at: () => 'NOW()' })
        .where(
          "usuario_id = :usuarioId AND evento_id = :eventoId AND estado = 'aprobado' AND usado_at IS NULL",
          { usuarioId: updated.titular_id, eventoId: updated.evento_id },
        )
        .execute();

      await this.registrarAcceso(
        em,
        updated,
        operador_id,
        'aceptada',
        'Acceso aceptado',
      );

      return { entrada: updated, yaEstabaUsada: false };
    });
  }

  async cancelar(id: string): Promise<Entrada> {
    return this.dataSource.transaction((em) => this.cancelarConClient(em, id));
  }

  /**
   * Igual que `cancelar`, pero dentro de una transaccion ya abierta por el
   * llamador (PagosService, para que la anulacion de la entrada y el reembolso
   * del pago sean atomicos entre si).
   */
  async cancelarConClient(em: EntityManager, id: string): Promise<Entrada> {
    const entrada = await this.bloquear(em, id);
    if (entrada.status === 'cancelada') {
      return entrada;
    }
    if (entrada.status === 'usada') {
      throw new Error('ENTRADA_YA_USADA');
    }
    const updated = await this.actualizarYDevolver(em, id, {
      status: 'cancelada',
    });
    await em.update(
      EventoEntity,
      { id: entrada.evento_id },
      { entradas_disponibles: () => 'entradas_disponibles + 1' },
    );
    return updated;
  }

  async expirar(
    id: string,
    operador_id: string,
  ): Promise<{ entrada: Entrada; yaEstabaUsada: boolean }> {
    return this.dataSource.transaction(async (em) => {
      const entrada = await this.bloquear(em, id);

      // No se pisa el estado 'usada': conserva la evidencia del acceso y las
      // metricas de asistencia.
      if (entrada.status === 'usada') {
        await this.registrarAcceso(
          em,
          entrada,
          operador_id,
          'usada',
          'No se puede expirar una entrada ya usada',
        );
        return { entrada, yaEstabaUsada: true };
      }

      const updated = await this.actualizarYDevolver(em, id, {
        status: 'expirada',
      });

      await this.registrarAcceso(
        em,
        updated,
        operador_id,
        'expirada',
        'Expiracion manual',
      );

      return { entrada: updated, yaEstabaUsada: false };
    });
  }

  /** Lee la entrada con bloqueo de fila (FOR UPDATE) dentro de la transaccion. */
  private async bloquear(
    em: EntityManager,
    id: string,
  ): Promise<EntradaEntity> {
    const entrada = await em.findOne(EntradaEntity, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!entrada) {
      throw new Error('ENTRADA_NO_ENCONTRADA');
    }
    return entrada;
  }

  private async actualizarYDevolver(
    em: EntityManager,
    id: string,
    cambios: QueryDeepPartialEntity<EntradaEntity>,
  ): Promise<EntradaEntity> {
    const resultado = await em
      .createQueryBuilder()
      .update(EntradaEntity)
      .set(cambios)
      .where('id = :id', { id })
      .returning('*')
      .execute();
    return filaDevuelta<EntradaEntity>(resultado);
  }

  private async registrarAcceso(
    em: EntityManager,
    entrada: Pick<EntradaEntity, 'id' | 'evento_id'>,
    operador_id: string,
    resultado: AccesoEntity['resultado'],
    detalle: string,
  ): Promise<void> {
    await em.insert(AccesoEntity, {
      entrada_id: entrada.id,
      evento_id: entrada.evento_id,
      operador_id,
      resultado,
      detalle,
    });
  }
}
