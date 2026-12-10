// =============================================================================
// ARCHIVO: backend/src/catering/catering.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "catering".
// Ejecuta altas, ediciones, bajas y consultas filtradas por evento, rol y categoria.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Catering, Rol } from '../common/domain.types';
import { CateringEntity } from '../database/entities';
import { primeraFila } from '../database/raw-rows';

@Injectable()
export class CateringRepository {
  constructor(
    @InjectRepository(CateringEntity)
    private readonly repo: Repository<CateringEntity>,
  ) {}

  async create(
    evento_id: string,
    data: {
      categoria: string;
      nombre: string;
      descripcion?: string | null;
      precio: number;
      activo?: boolean;
      imagen_url?: string | null;
    },
  ): Promise<Catering> {
    const item = this.repo.create({
      evento_id,
      categoria: data.categoria,
      nombre: data.nombre,
      descripcion: data.descripcion ?? null,
      precio: data.precio,
      activo: data.activo ?? true,
      imagen_url: data.imagen_url ?? null,
    });
    return this.repo.save(item);
  }

  async findById(id: string): Promise<Catering | null> {
    return this.repo.findOne({ where: { id }, relations: ['evento'] });
  }

  async findByIds(ids: string[]): Promise<Catering[]> {
    if (ids.length === 0) return [];
    return this.repo.find({ where: { id: In(ids) } });
  }

  async listByEvento(
    evento_id: string,
    includeInactive = false,
  ): Promise<Catering[]> {
    return this.repo.find({
      where: includeInactive ? { evento_id } : { evento_id, activo: true },
      order: { categoria: 'ASC', nombre: 'ASC' },
    });
  }

  async list(
    filters: {
      evento_id?: string;
      categoria?: string;
      rol?: Rol;
      organizador_id?: string;
    } = {},
  ): Promise<Catering[]> {
    const qb = this.repo
      .createQueryBuilder('catering')
      .innerJoin('catering.evento', 'eventos')
      .orderBy('catering.created_at', 'DESC');

    if (filters.evento_id) {
      qb.andWhere('catering.evento_id = :eventoId', {
        eventoId: filters.evento_id,
      });
    }
    if (filters.categoria) {
      qb.andWhere('catering.categoria = :categoria', {
        categoria: filters.categoria,
      });
    }

    // Solo el admin ve todo; el resto ve lo publicado y activo.
    if (filters.rol === 'participant' || filters.rol === 'staff') {
      qb.andWhere('eventos.estado = :publicado', { publicado: 'publicado' });
      qb.andWhere('catering.activo = true');
    } else if (filters.rol === 'organizer' && filters.organizador_id) {
      qb.andWhere(
        '(eventos.estado = :publicado OR eventos.organizador_id = :organizadorId)',
        { publicado: 'publicado', organizadorId: filters.organizador_id },
      );
      qb.andWhere(
        '(catering.activo = true OR eventos.organizador_id = :organizadorId)',
        { organizadorId: filters.organizador_id },
      );
    }

    return qb.getMany();
  }

  async update(
    id: string,
    data: {
      categoria?: string;
      nombre?: string;
      descripcion?: string | null;
      precio?: number;
      activo?: boolean;
      imagen_url?: string | null;
    },
  ): Promise<Catering> {
    const cambios: Partial<CateringEntity> = {};
    if (data.categoria !== undefined) cambios.categoria = data.categoria;
    if (data.nombre !== undefined) cambios.nombre = data.nombre;
    if (data.descripcion !== undefined) cambios.descripcion = data.descripcion;
    if (data.precio !== undefined) cambios.precio = data.precio;
    if (data.activo !== undefined) cambios.activo = data.activo;
    if (data.imagen_url !== undefined) cambios.imagen_url = data.imagen_url;

    // Sin campos que actualizar no se arma un UPDATE vacio.
    if (Object.keys(cambios).length === 0) {
      const actual = await this.findById(id);
      if (!actual) throw new Error('CATERING_NO_ENCONTRADO');
      return actual;
    }

    const resultado = await this.repo
      .createQueryBuilder()
      .update(CateringEntity)
      .set(cambios)
      .where('id = :id', { id })
      .returning('*')
      .execute();
    const fila = primeraFila<CateringEntity>(resultado);
    if (!fila) throw new Error('CATERING_NO_ENCONTRADO');
    return fila;
  }

  async remove(id: string): Promise<void> {
    const resultado = await this.repo.delete({ id });
    if (!resultado.affected) throw new Error('CATERING_NO_ENCONTRADO');
  }
}
