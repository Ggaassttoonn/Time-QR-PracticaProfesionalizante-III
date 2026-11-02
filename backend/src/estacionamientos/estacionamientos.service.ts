import {
  Injectable,
  Optional,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { EstacionamientosRepository } from './estacionamientos.repository';
import { CreateEstacionamientoDto } from './dto/create-estacionamiento.dto';
import { UpdateEstacionamientoDto } from './dto/update-estacionamiento.dto';
import { QrService } from '../qr/qr.service';
import { Usuario, EstacionamientoEstado } from '../common/domain.types';
import { hasRole } from '../common/helpers/roles.helper';

@Injectable()
export class EstacionamientosService {
  constructor(
    private readonly estacionamientosRepository: EstacionamientosRepository,
    @Optional() private readonly qrService: QrService = new QrService(),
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

  async getQr(id: string, origin: string) {
    const estacionamiento = await this.getById(id);
    const capacidad = Number(estacionamiento.capacidad);
    const ocupados = Number(estacionamiento.ocupados);
    const libres = Math.max(capacidad - ocupados, 0);
    const url = this.qrService.buildEstacionamientoUrl(
      origin,
      estacionamiento.id,
    );
    const [qrDataUrl, svg] = await Promise.all([
      this.qrService.generateDataUrl(url),
      this.qrService.generateSvg(url),
    ]);
    return {
      estacionamiento,
      libres,
      url,
      qrDataUrl,
      svg,
    };
  }

  async getQrBuffer(id: string, origin: string): Promise<Buffer> {
    const estacionamiento = await this.getById(id);
    const url = this.qrService.buildEstacionamientoUrl(
      origin,
      estacionamiento.id,
    );
    return this.qrService.generatePngBuffer(url);
  }

  async validarQr(
    user: Usuario,
    id: string,
    accion: 'ingreso' | 'egreso' = 'ingreso',
  ) {
    if (!hasRole(user, 'admin', 'organizer', 'staff')) {
      throw new ForbiddenException('No autorizado');
    }
    const estacionamiento = await this.getById(id);
    if (estacionamiento.estado === 'cerrado') {
      throw new ConflictException('El estacionamiento esta cerrado');
    }

    const capacidad = Number(estacionamiento.capacidad);
    const ocupados = Number(estacionamiento.ocupados);

    if (accion === 'ingreso') {
      if (estacionamiento.estado === 'lleno' || ocupados >= capacidad) {
        throw new ConflictException(
          'El estacionamiento no tiene lugares disponibles',
        );
      }
      const nuevosOcupados = ocupados + 1;
      const nuevoEstado: EstacionamientoEstado =
        nuevosOcupados >= capacidad ? 'lleno' : 'disponible';
      const actualizado = await this.estacionamientosRepository.update(id, {
        ocupados: nuevosOcupados,
        estado: nuevoEstado,
      });
      return {
        estacionamiento: actualizado,
        accion: 'ingreso' as const,
        libres: Math.max(capacidad - nuevosOcupados, 0),
      };
    }

    if (ocupados <= 0) {
      throw new ConflictException('No hay vehiculos registrados para egreso');
    }
    const nuevosOcupados = ocupados - 1;
    const nuevoEstado: EstacionamientoEstado =
      nuevosOcupados >= capacidad ? 'lleno' : 'disponible';
    const actualizado = await this.estacionamientosRepository.update(id, {
      ocupados: nuevosOcupados,
      estado: nuevoEstado,
    });
    return {
      estacionamiento: actualizado,
      accion: 'egreso' as const,
      libres: Math.max(capacidad - nuevosOcupados, 0),
    };
  }
}
