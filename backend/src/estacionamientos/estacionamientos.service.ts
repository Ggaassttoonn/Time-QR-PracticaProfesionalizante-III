import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { EstacionamientosRepository } from './estacionamientos.repository';
import { CreateEstacionamientoDto } from './dto/create-estacionamiento.dto';
import { UpdateEstacionamientoDto } from './dto/update-estacionamiento.dto';
import { Usuario, EstacionamientoEstado } from '../common/domain.types';
import { hasRole } from '../common/helpers/roles.helper';

@Injectable()
export class EstacionamientosService {
  constructor(
    private readonly estacionamientosRepository: EstacionamientosRepository,
  ) {}

  async list(estado?: EstacionamientoEstado, search?: string) {
    return this.estacionamientosRepository.list({ estado, search });
  }

  async getById(id: string) {
    const estacionamiento = await this.estacionamientosRepository.findById(id);
    if (!estacionamiento) {
      throw new NotFoundException('Estacionamiento no encontrado');
    }
    return estacionamiento;
  }

  async create(user: Usuario, dto: CreateEstacionamientoDto) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const ocupados = dto.ocupados ?? 0;
    if (ocupados > dto.capacidad) {
      throw new BadRequestException('ocupados no puede superar la capacidad');
    }
    return this.estacionamientosRepository.create({
      nombre: dto.nombre,
      lugar: dto.lugar,
      capacidad: dto.capacidad,
      ocupados: dto.ocupados,
      precio: dto.precio,
      estado: dto.estado,
    });
  }

  async update(user: Usuario, id: string, dto: UpdateEstacionamientoDto) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const estacionamiento = await this.estacionamientosRepository.findById(id);
    if (!estacionamiento) {
      throw new NotFoundException('Estacionamiento no encontrado');
    }
    const capacidadFinal = dto.capacidad ?? Number(estacionamiento.capacidad);
    const ocupadosFinal = dto.ocupados ?? Number(estacionamiento.ocupados);
    if (ocupadosFinal > capacidadFinal) {
      throw new BadRequestException('ocupados no puede superar la capacidad');
    }
    try {
      return await this.estacionamientosRepository.update(id, {
        nombre: dto.nombre,
        lugar: dto.lugar,
        capacidad: dto.capacidad,
        ocupados: dto.ocupados,
        precio: dto.precio,
        estado: dto.estado,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'ESTACIONAMIENTO_NO_ENCONTRADO'
      ) {
        throw new NotFoundException('Estacionamiento no encontrado');
      }
      throw error;
    }
  }

  async remove(user: Usuario, id: string) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const estacionamiento = await this.estacionamientosRepository.findById(id);
    if (!estacionamiento) {
      throw new NotFoundException('Estacionamiento no encontrado');
    }
    try {
      await this.estacionamientosRepository.remove(id);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'ESTACIONAMIENTO_NO_ENCONTRADO'
      ) {
        throw new NotFoundException('Estacionamiento no encontrado');
      }
      throw error;
    }
    return { id };
  }
}
