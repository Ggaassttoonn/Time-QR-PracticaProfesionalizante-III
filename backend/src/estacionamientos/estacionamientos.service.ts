// =============================================================================
// ARCHIVO: backend/src/estacionamientos/estacionamientos.service.ts
// FUNCION: Reglas de negocio de estacionamientos: alta/edicion por propietario,
// control de capacidad y ocupacion, reservas de zonas y validacion QR ingreso/egreso.
// =============================================================================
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
import { EventosRepository } from '../eventos/eventos.repository';
import { QrService } from '../qr/qr.service';
import { Usuario, EstacionamientoEstado } from '../common/domain.types';
import { canManageEvent, hasRole } from '../common/helpers/roles.helper';

@Injectable()
export class EstacionamientosService {
  constructor(
    private readonly estacionamientosRepository: EstacionamientosRepository,
    private readonly eventosRepository: EventosRepository,
    @Optional() private readonly qrService: QrService = new QrService(),
  ) {}

  async list(
    estado?: EstacionamientoEstado,
    search?: string,
    eventoId?: string,
  ) {
    return this.estacionamientosRepository.list({
      estado,
      search,
      evento_id: eventoId,
    });
  }

  async listByEvento(user: Usuario, eventoId: string) {
    const evento = await this.eventosRepository.findById(eventoId);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (
      evento.estado !== 'publicado' &&
      !canManageEvent(user, evento.organizador_id)
    ) {
      throw new ForbiddenException('No autorizado');
    }
    return this.estacionamientosRepository.list({ evento_id: eventoId });
  }

  private async getEventoParaGestion(user: Usuario, eventoId: string) {
    const evento = await this.eventosRepository.findById(eventoId);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ForbiddenException('No autorizado');
    }
    return evento;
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
    const evento = await this.getEventoParaGestion(user, dto.evento_id);
    if (!evento.tiene_estacionamiento) {
      throw new ConflictException(
        'Este evento no tiene estacionamiento habilitado',
      );
    }
    const ocupados = dto.ocupados ?? 0;
    if (ocupados > dto.capacidad) {
      throw new BadRequestException('ocupados no puede superar la capacidad');
    }
    return this.estacionamientosRepository.create({
      evento_id: dto.evento_id,
      nombre: dto.nombre,
      lugar: dto.lugar,
      capacidad: dto.capacidad,
      ocupados: dto.ocupados,
      precio: dto.precio,
      estado: dto.estado,
      ...(dto.zonas !== undefined ? { zonas: dto.zonas } : {}),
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
    if (dto.evento_id !== undefined) {
      const eventoDestino = await this.getEventoParaGestion(
        user,
        dto.evento_id,
      );
      if (!eventoDestino.tiene_estacionamiento) {
        throw new ConflictException(
          'Este evento no tiene estacionamiento habilitado',
        );
      }
    }
    const capacidadFinal = dto.capacidad ?? Number(estacionamiento.capacidad);
    const ocupadosFinal = dto.ocupados ?? Number(estacionamiento.ocupados);
    if (ocupadosFinal > capacidadFinal) {
      throw new BadRequestException('ocupados no puede superar la capacidad');
    }
    try {
      return await this.estacionamientosRepository.update(id, {
        evento_id: dto.evento_id,
        nombre: dto.nombre,
        lugar: dto.lugar,
        capacidad: dto.capacidad,
        ocupados: dto.ocupados,
        precio: dto.precio,
        estado: dto.estado,
        ...(dto.zonas !== undefined ? { zonas: dto.zonas } : {}),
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
    if (estacionamiento.estaCerrado()) {
      throw new ConflictException('El estacionamiento esta cerrado');
    }

    if (accion === 'ingreso') {
      const ocupacion = estacionamiento.registrarIngreso();
      if (!ocupacion) {
        throw new ConflictException(
          'El estacionamiento no tiene lugares disponibles',
        );
      }
      const actualizado = await this.estacionamientosRepository.update(id, {
        ocupados: ocupacion.ocupados,
        estado: ocupacion.estado,
      });
      return {
        estacionamiento: actualizado,
        accion: 'ingreso' as const,
        libres: ocupacion.libres,
      };
    }

    const ocupacion = estacionamiento.registrarEgreso();
    if (!ocupacion) {
      throw new ConflictException('No hay vehiculos registrados para egreso');
    }
    const actualizado = await this.estacionamientosRepository.update(id, {
      ocupados: ocupacion.ocupados,
      estado: ocupacion.estado,
    });
    return {
      estacionamiento: actualizado,
      accion: 'egreso' as const,
      libres: ocupacion.libres,
    };
  }
}
