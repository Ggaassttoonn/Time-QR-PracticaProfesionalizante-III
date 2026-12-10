// =============================================================================
// ARCHIVO: backend/src/estacionamientos/estacionamientos.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "estacionamientos".
// Ejecuta CRUD de sectores, filtros por evento/estado y control atomico de cupos.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  Estacionamiento,
  EstacionamientoEstado,
  EstacionamientoZona,
} from '../common/domain.types';
import { EstacionamientoEntity } from '../database/entities';
import { primeraFila } from '../database/raw-rows';

export type EstacionamientoListFilters = {
  estado?: EstacionamientoEstado;
  search?: string;
  evento_id?: string;
};

@Injectable()
export class EstacionamientosRepository {
  constructor(
    @InjectRepository(EstacionamientoEntity)
    private readonly repo: Repository<EstacionamientoEntity>,
  ) {}

  async create(data: {
    evento_id: string;
    nombre: string;
    lugar: string;
    capacidad: number;
    ocupados?: number;
    precio?: number;
    estado?: EstacionamientoEstado;
    zonas?: EstacionamientoZona[];
  }): Promise<Estacionamiento> {
    const estacionamiento = this.repo.create({
      evento_id: data.evento_id,
      nombre: data.nombre,
      lugar: data.lugar,
      capacidad: data.capacidad,
      ocupados: data.ocupados ?? 0,
      precio: data.precio ?? 0,
      estado: data.estado ?? 'disponible',
      zonas: data.zonas,
    });
    return this.repo.save(estacionamiento);
  }

  async findById(id: string): Promise<Estacionamiento | null> {
    return this.repo.findOne({ where: { id }, relations: ['evento'] });
  }

  async findByIds(ids: string[]): Promise<Estacionamiento[]> {
    if (ids.length === 0) return [];
    return this.repo.find({ where: { id: In(ids) } });
  }

  async findByEventoIds(eventoIds: string[]): Promise<Estacionamiento[]> {
    if (eventoIds.length === 0) return [];
    return this.repo.find({ where: { evento_id: In(eventoIds) } });
  }

  async list(
    filters: EstacionamientoListFilters = {},
  ): Promise<Estacionamiento[]> {
    const qb = this.repo
      .createQueryBuilder('estacionamientos')
      .orderBy('estacionamientos.nombre', 'ASC');

    if (filters.estado) {
      qb.andWhere('estacionamientos.estado = :estado', {
        estado: filters.estado,
      });
    }
    if (filters.evento_id) {
      qb.andWhere('estacionamientos.evento_id = :eventoId', {
        eventoId: filters.evento_id,
      });
    }
    if (filters.search) {
      qb.andWhere(
        '(estacionamientos.nombre ILIKE :busqueda OR estacionamientos.lugar ILIKE :busqueda)',
        { busqueda: `%${filters.search}%` },
      );
    }

    return qb.getMany();
  }

  async update(
    id: string,
    data: {
      evento_id?: string;
      nombre?: string;
      lugar?: string;
      capacidad?: number;
      ocupados?: number;
      precio?: number;
      estado?: EstacionamientoEstado;
      zonas?: EstacionamientoZona[];
    },
  ): Promise<Estacionamiento> {
    const cambios: Partial<EstacionamientoEntity> = {};
    if (data.evento_id !== undefined) cambios.evento_id = data.evento_id;
    if (data.nombre !== undefined) cambios.nombre = data.nombre;
    if (data.lugar !== undefined) cambios.lugar = data.lugar;
    if (data.capacidad !== undefined) cambios.capacidad = data.capacidad;
    if (data.ocupados !== undefined) cambios.ocupados = data.ocupados;
    if (data.precio !== undefined) cambios.precio = data.precio;
    if (data.estado !== undefined) cambios.estado = data.estado;
    if (data.zonas !== undefined) cambios.zonas = data.zonas;

    // Sin campos que actualizar no se arma un UPDATE vacio.
    if (Object.keys(cambios).length === 0) {
      const actual = await this.findById(id);
      if (!actual) throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
      return actual;
    }

    const resultado = await this.repo
      .createQueryBuilder()
      .update(EstacionamientoEntity)
      .set(cambios)
      .where('id = :id', { id })
      .returning('*')
      .execute();
    const fila = primeraFila<EstacionamientoEntity>(resultado);
    if (!fila) throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
    return fila;
  }

  async remove(id: string): Promise<void> {
    const resultado = await this.repo.delete({ id });
    if (!resultado.affected) throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
  }
}
