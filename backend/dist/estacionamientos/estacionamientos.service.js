"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EstacionamientosService = void 0;
const common_1 = require("@nestjs/common");
const estacionamientos_repository_1 = require("./estacionamientos.repository");
const eventos_repository_1 = require("../eventos/eventos.repository");
const qr_service_1 = require("../qr/qr.service");
const roles_helper_1 = require("../common/helpers/roles.helper");
let EstacionamientosService = class EstacionamientosService {
    estacionamientosRepository;
    eventosRepository;
    qrService;
    constructor(estacionamientosRepository, eventosRepository, qrService = new qr_service_1.QrService()) {
        this.estacionamientosRepository = estacionamientosRepository;
        this.eventosRepository = eventosRepository;
        this.qrService = qrService;
    }
    async list(estado, search, eventoId) {
        return this.estacionamientosRepository.list({
            estado,
            search,
            evento_id: eventoId,
        });
    }
    async listByEvento(user, eventoId) {
        const evento = await this.eventosRepository.findById(eventoId);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (evento.estado !== 'publicado' &&
            !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        return this.estacionamientosRepository.list({ evento_id: eventoId });
    }
    async getEventoParaGestion(user, eventoId) {
        const evento = await this.eventosRepository.findById(eventoId);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        return evento;
    }
    async getById(id) {
        const estacionamiento = await this.estacionamientosRepository.findById(id);
        if (!estacionamiento) {
            throw new common_1.NotFoundException('Estacionamiento no encontrado');
        }
        return estacionamiento;
    }
    async create(user, dto) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const evento = await this.getEventoParaGestion(user, dto.evento_id);
        if (!evento.tiene_estacionamiento) {
            throw new common_1.ConflictException('Este evento no tiene estacionamiento habilitado');
        }
        const ocupados = dto.ocupados ?? 0;
        if (ocupados > dto.capacidad) {
            throw new common_1.BadRequestException('ocupados no puede superar la capacidad');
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
    async update(user, id, dto) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const estacionamiento = await this.estacionamientosRepository.findById(id);
        if (!estacionamiento) {
            throw new common_1.NotFoundException('Estacionamiento no encontrado');
        }
        if (dto.evento_id !== undefined) {
            const eventoDestino = await this.getEventoParaGestion(user, dto.evento_id);
            if (!eventoDestino.tiene_estacionamiento) {
                throw new common_1.ConflictException('Este evento no tiene estacionamiento habilitado');
            }
        }
        const capacidadFinal = dto.capacidad ?? Number(estacionamiento.capacidad);
        const ocupadosFinal = dto.ocupados ?? Number(estacionamiento.ocupados);
        if (ocupadosFinal > capacidadFinal) {
            throw new common_1.BadRequestException('ocupados no puede superar la capacidad');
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
        }
        catch (error) {
            if (error instanceof Error &&
                error.message === 'ESTACIONAMIENTO_NO_ENCONTRADO') {
                throw new common_1.NotFoundException('Estacionamiento no encontrado');
            }
            throw error;
        }
    }
    async remove(user, id) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const estacionamiento = await this.estacionamientosRepository.findById(id);
        if (!estacionamiento) {
            throw new common_1.NotFoundException('Estacionamiento no encontrado');
        }
        try {
            await this.estacionamientosRepository.remove(id);
        }
        catch (error) {
            if (error instanceof Error &&
                error.message === 'ESTACIONAMIENTO_NO_ENCONTRADO') {
                throw new common_1.NotFoundException('Estacionamiento no encontrado');
            }
            throw error;
        }
        return { id };
    }
    async getQr(id, origin) {
        const estacionamiento = await this.getById(id);
        const capacidad = Number(estacionamiento.capacidad);
        const ocupados = Number(estacionamiento.ocupados);
        const libres = Math.max(capacidad - ocupados, 0);
        const url = this.qrService.buildEstacionamientoUrl(origin, estacionamiento.id);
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
    async getQrBuffer(id, origin) {
        const estacionamiento = await this.getById(id);
        const url = this.qrService.buildEstacionamientoUrl(origin, estacionamiento.id);
        return this.qrService.generatePngBuffer(url);
    }
    async validarQr(user, id, accion = 'ingreso') {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer', 'staff')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const estacionamiento = await this.getById(id);
        if (estacionamiento.estado === 'cerrado') {
            throw new common_1.ConflictException('El estacionamiento esta cerrado');
        }
        const capacidad = Number(estacionamiento.capacidad);
        const ocupados = Number(estacionamiento.ocupados);
        if (accion === 'ingreso') {
            if (estacionamiento.estado === 'lleno' || ocupados >= capacidad) {
                throw new common_1.ConflictException('El estacionamiento no tiene lugares disponibles');
            }
            const nuevosOcupados = ocupados + 1;
            const nuevoEstado = nuevosOcupados >= capacidad ? 'lleno' : 'disponible';
            const actualizado = await this.estacionamientosRepository.update(id, {
                ocupados: nuevosOcupados,
                estado: nuevoEstado,
            });
            return {
                estacionamiento: actualizado,
                accion: 'ingreso',
                libres: Math.max(capacidad - nuevosOcupados, 0),
            };
        }
        if (ocupados <= 0) {
            throw new common_1.ConflictException('No hay vehiculos registrados para egreso');
        }
        const nuevosOcupados = ocupados - 1;
        const nuevoEstado = nuevosOcupados >= capacidad ? 'lleno' : 'disponible';
        const actualizado = await this.estacionamientosRepository.update(id, {
            ocupados: nuevosOcupados,
            estado: nuevoEstado,
        });
        return {
            estacionamiento: actualizado,
            accion: 'egreso',
            libres: Math.max(capacidad - nuevosOcupados, 0),
        };
    }
};
exports.EstacionamientosService = EstacionamientosService;
exports.EstacionamientosService = EstacionamientosService = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [estacionamientos_repository_1.EstacionamientosRepository,
        eventos_repository_1.EventosRepository,
        qr_service_1.QrService])
], EstacionamientosService);
//# sourceMappingURL=estacionamientos.service.js.map