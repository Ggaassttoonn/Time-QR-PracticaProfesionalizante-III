// =============================================================================
// ARCHIVO: backend/src/qr-login/qr-login.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "sesiones_qr".
// Crea sesiones con TTL de 2 minutos, consulta estado y aprueba de forma atomica.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SesionQr } from '../common/domain.types';
import { isUuid } from '../common/helpers/uuid.helper';
import { SesionQrEntity } from '../database/entities';
import { primeraFila, filaDevuelta } from '../database/raw-rows';

const TTL_MINUTES = 2;

@Injectable()
export class QrLoginRepository {
  constructor(
    @InjectRepository(SesionQrEntity)
    private readonly repo: Repository<SesionQrEntity>,
  ) {}

  async create(): Promise<SesionQr> {
    // Token y vencimiento los calcula la base para usar su reloj.
    const resultado = await this.repo
      .createQueryBuilder()
      .insert()
      .into(SesionQrEntity)
      .values({
        token: () => 'gen_random_uuid()',
        expires_at: () => `NOW() + interval '${TTL_MINUTES} minutes'`,
      })
      .returning('*')
      .execute();
    return SesionQr.fromRow(filaDevuelta<SesionQrEntity>(resultado));
  }

  async findById(id: string): Promise<SesionQr | null> {
    const session = await this.repo.findOne({ where: { id } });
    if (!session) return null;
    if (
      session.status === 'pending' &&
      new Date() > new Date(session.expires_at)
    ) {
      await this.repo.update({ id }, { status: 'expired' });
      return SesionQr.fromRow({ ...session, status: 'expired' });
    }
    return SesionQr.fromRow(session);
  }

  async approve(
    id: string,
    token: string,
    usuario_id: string,
  ): Promise<SesionQr | null> {
    // El token es UUID: uno con otro formato no puede coincidir (evita un error de tipo en PostgreSQL).
    if (!isUuid(token)) return null;
    const resultado = await this.repo
      .createQueryBuilder()
      .update(SesionQrEntity)
      .set({ status: 'approved', usuario_id })
      .where(
        `id = :id AND token = :token AND status = 'pending' AND expires_at > NOW()`,
        { id, token },
      )
      .returning('*')
      .execute();
    const fila = primeraFila<SesionQrEntity>(resultado);
    return fila ? SesionQr.fromRow(fila) : null;
  }

  /**
   * RF-06: entrega el JWT una sola vez. Marca la sesion aprobada como usada de
   * forma atomica; solo una poll recibe la fila (y el token), cualquier otra
   * obtiene null.
   */
  async consumeApproved(id: string, token: string): Promise<SesionQr | null> {
    if (!isUuid(token)) return null;
    const resultado = await this.repo
      .createQueryBuilder()
      .update(SesionQrEntity)
      .set({ status: 'expired' })
      .where(`id = :id AND token = :token AND status = 'approved'`, {
        id,
        token,
      })
      .returning('*')
      .execute();
    const fila = primeraFila<SesionQrEntity>(resultado);
    return fila ? SesionQr.fromRow(fila) : null;
  }
}
