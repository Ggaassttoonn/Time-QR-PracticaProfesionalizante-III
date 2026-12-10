// =============================================================================
// ARCHIVO: backend/src/stats/accesos.repository.ts
// FUNCION: Repositorio TypeORM de lectura de "accesos" para historial por evento
// con el correo del operador que ejecuto cada validacion.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccesoEntity } from '../database/entities';

export type AccesoConOperadorRow = {
  id: string;
  entrada_id: string;
  evento_id: string;
  operador_id: string;
  operador_email: string | null;
  resultado: AccesoEntity['resultado'];
  detalle: string | null;
  created_at: Date;
};

@Injectable()
export class AccesosRepository {
  constructor(
    @InjectRepository(AccesoEntity)
    private readonly repo: Repository<AccesoEntity>,
  ) {}

  /** Ultimos 200 accesos de un evento con el email del operador. */
  async listarPorEvento(eventoId: string): Promise<AccesoConOperadorRow[]> {
    return this.repo
      .createQueryBuilder('a')
      .leftJoin('a.operador', 'u')
      .select('a.id', 'id')
      .addSelect('a.entrada_id', 'entrada_id')
      .addSelect('a.evento_id', 'evento_id')
      .addSelect('a.operador_id', 'operador_id')
      .addSelect('u.email', 'operador_email')
      .addSelect('a.resultado', 'resultado')
      .addSelect('a.detalle', 'detalle')
      .addSelect('a.created_at', 'created_at')
      .where('a.evento_id = :eventoId', { eventoId })
      .orderBy('a.created_at', 'DESC')
      .limit(200)
      .getRawMany<AccesoConOperadorRow>();
  }
}
