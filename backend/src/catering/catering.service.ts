// =============================================================================
// ARCHIVO: backend/src/catering/catering.service.ts
// FUNCION: Reglas de negocio para el menu de catering de cada evento.
// Valida permisos por rol/propietario, visibilidad de items activos y codigos QR.
// =============================================================================
import {
  Injectable,
  Optional,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { CateringRepository } from './catering.repository';
import { CreateCateringDto } from './dto/create-catering.dto';
import { UpdateCateringDto } from './dto/update-catering.dto';
import { EventosRepository } from '../eventos/eventos.repository';
import { QrService } from '../qr/qr.service';
import { Usuario } from '../common/domain.types';
import { canManageEvent, hasRole } from '../common/helpers/roles.helper';

@Injectable()
export class CateringService {
  constructor(
    private readonly cateringRepository: CateringRepository,
    private readonly eventosRepository: EventosRepository,
    @Optional() private readonly qrService: QrService = new QrService(),
  ) {}

  async listByEvento(user: Usuario, eventoId: string) {
    const evento = await this.getEventoVisible(user, eventoId);
    const soloActivos = !canManageEvent(user, evento.organizador_id);
    const catering = await this.cateringRepository.listByEvento(
      eventoId,
      !soloActivos,
    );
    return catering;
  }

  async list(user: Usuario, eventoId?: string, categoria?: string) {
    if (eventoId) {
      await this.getEventoVisible(user, eventoId);
    }
    const catering = await this.cateringRepository.list({
      evento_id: eventoId,
      categoria,
      rol: user.rol,
      organizador_id: user.id,
    });
    return catering;
  }

  async create(user: Usuario, eventoId: string, dto: CreateCateringDto) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const evento = await this.getEventoParaGestion(user, eventoId);
    if (!evento.tiene_catering) {
      throw new ConflictException('Este evento no tiene catering habilitado');
    }
    return this.cateringRepository.create(eventoId, {
      categoria: dto.categoria,
      nombre: dto.nombre,
      descripcion: dto.descripcion ?? null,
      precio: dto.precio,
      activo: dto.activo,
      imagen_url: dto.imagen_url ?? null,
    });
  }

  async update(user: Usuario, id: string, dto: UpdateCateringDto) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const catering = await this.cateringRepository.findById(id);
    if (!catering) {
      throw new NotFoundException('Catering no encontrado');
    }
    await this.getEventoParaGestion(user, catering.evento_id);
    try {
      return await this.cateringRepository.update(id, {
        categoria: dto.categoria,
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        precio: dto.precio,
        activo: dto.activo,
        imagen_url: dto.imagen_url,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'CATERING_NO_ENCONTRADO'
      ) {
        throw new NotFoundException('Catering no encontrado');
      }
      throw error;
    }
  }

  async remove(user: Usuario, id: string) {
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ForbiddenException('No autorizado');
    }
    const catering = await this.cateringRepository.findById(id);
    if (!catering) {
      throw new NotFoundException('Catering no encontrado');
    }
    await this.getEventoParaGestion(user, catering.evento_id);
    try {
      await this.cateringRepository.remove(id);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'CATERING_NO_ENCONTRADO'
      ) {
        throw new NotFoundException('Catering no encontrado');
      }
      throw error;
    }
    return { id };
  }

  async getById(user: Usuario, id: string) {
    const catering = await this.cateringRepository.findById(id);
    if (!catering) {
      throw new NotFoundException('Catering no encontrado');
    }
    const evento = await this.getEventoVisible(user, catering.evento_id);
    if (!catering.activo && !canManageEvent(user, evento.organizador_id)) {
      throw new NotFoundException('Catering no encontrado');
    }
    return { catering, evento };
  }

  async getQr(user: Usuario, id: string, origin: string) {
    const { catering, evento } = await this.getById(user, id);
    const url = this.qrService.buildCateringUrl(origin, catering.id);
    const [qrDataUrl, svg] = await Promise.all([
      this.qrService.generateDataUrl(url),
      this.qrService.generateSvg(url),
    ]);
    return {
      catering,
      eventName: evento.nombre,
      url,
      qrDataUrl,
      svg,
    };
  }

  async getQrBuffer(
    user: Usuario,
    id: string,
    origin: string,
  ): Promise<Buffer> {
    const { catering } = await this.getById(user, id);
    const url = this.qrService.buildCateringUrl(origin, catering.id);
    return this.qrService.generatePngBuffer(url);
  }

  async validarQr(user: Usuario, id: string) {
    if (!hasRole(user, 'admin', 'organizer', 'staff')) {
      throw new ForbiddenException('No autorizado');
    }
    const catering = await this.cateringRepository.findById(id);
    if (!catering) {
      throw new NotFoundException('Catering no encontrado');
    }
    const evento = await this.eventosRepository.findById(catering.evento_id);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (!canManageEvent(user, evento.organizador_id) && user.rol !== 'staff') {
      throw new ForbiddenException('No autorizado');
    }
    if (evento.estaCancelado()) {
      throw new ConflictException('El evento esta cancelado');
    }
    if (evento.estado !== 'publicado') {
      throw new ConflictException('El evento no esta publicado');
    }
    if (!catering.activo) {
      throw new ConflictException('El servicio de catering esta inactivo');
    }
    return {
      valid: true,
      catering,
      eventName: evento.nombre,
      operadorId: user.id,
      validatedAt: new Date().toISOString(),
    };
  }

  private async getEventoVisible(user: Usuario, eventoId: string) {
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
    return evento;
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
}
