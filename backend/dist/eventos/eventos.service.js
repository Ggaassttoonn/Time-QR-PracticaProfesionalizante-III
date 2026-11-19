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
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventosService = void 0;
const common_1 = require("@nestjs/common");
const eventos_repository_1 = require("./eventos.repository");
const roles_helper_1 = require("../common/helpers/roles.helper");
let EventosService = class EventosService {
    eventosRepository;
    constructor(eventosRepository) {
        this.eventosRepository = eventosRepository;
    }
    async list(user, estado) {
        return this.eventosRepository.list({
            rol: user.rol,
            organizador_id: user.id,
            estado,
        });
    }
    async create(user, dto) {
        const entradas = dto.entradas_disponibles ?? dto.aforo;
        if (entradas === undefined) {
            throw new common_1.BadRequestException('entradas_disponibles debe ser mayor a 0');
        }
        const fechaHora = new Date(dto.fecha_hora);
        if (fechaHora <= new Date()) {
            throw new common_1.BadRequestException('La fecha y hora deben ser futuras');
        }
        return this.eventosRepository.create({
            organizador_id: user.id,
            nombre: dto.nombre,
            descripcion: dto.descripcion ?? null,
            lugar: dto.lugar,
            direccion: dto.direccion ?? null,
            fecha_hora: fechaHora,
            entradas_disponibles: entradas,
            imagen_url: dto.imagen_url ?? null,
            precio: dto.precio ?? 0,
            tiene_catering: (0, roles_helper_1.isAdmin)(user) || user.rol === 'organizer'
                ? dto.tiene_catering
                : undefined,
            tiene_estacionamiento: (0, roles_helper_1.isAdmin)(user) || user.rol === 'organizer'
                ? dto.tiene_estacionamiento
                : undefined,
        });
    }
    async getById(user, id) {
        const evento = await this.eventosRepository.findById(id);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (evento.estado !== 'publicado' &&
            !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        return evento;
    }
    async update(user, id, dto) {
        const evento = await this.eventosRepository.findById(id);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const updates = {};
        if (dto.nombre !== undefined)
            updates.nombre = dto.nombre;
        if (dto.descripcion !== undefined)
            updates.descripcion = dto.descripcion;
        if (dto.lugar !== undefined)
            updates.lugar = dto.lugar;
        if (dto.direccion !== undefined)
            updates.direccion = dto.direccion;
        if (dto.fecha_hora !== undefined) {
            updates.fecha_hora = new Date(dto.fecha_hora);
        }
        const entradas = dto.entradas_disponibles ?? dto.aforo;
        if (entradas !== undefined)
            updates.entradas_disponibles = entradas;
        if (dto.imagen_url !== undefined)
            updates.imagen_url = dto.imagen_url;
        if (dto.ticket_imagen_url !== undefined)
            updates.ticket_imagen_url = dto.ticket_imagen_url;
        if (dto.precio !== undefined)
            updates.precio = dto.precio;
        if ((0, roles_helper_1.isAdmin)(user) || user.rol === 'organizer') {
            if (dto.tiene_catering !== undefined)
                updates.tiene_catering = dto.tiene_catering;
            if (dto.tiene_estacionamiento !== undefined) {
                updates.tiene_estacionamiento = dto.tiene_estacionamiento;
            }
        }
        return this.eventosRepository.update(id, updates);
    }
    async publicar(user, id) {
        const evento = await this.getByIdForManagement(user, id);
        if (evento.estado !== 'borrador') {
            throw new common_1.BadRequestException('Solo se puede publicar un evento en borrador');
        }
        return this.eventosRepository.updateEstado(id, 'publicado');
    }
    async cancelar(user, id) {
        const evento = await this.getByIdForManagement(user, id);
        if (evento.estado !== 'publicado') {
            throw new common_1.BadRequestException('Solo se puede cancelar un evento publicado');
        }
        return this.eventosRepository.updateEstado(id, 'cancelado');
    }
    async updateImagen(user, id, imagenUrl) {
        await this.getByIdForManagement(user, id);
        return this.eventosRepository.update(id, { imagen_url: imagenUrl });
    }
    async updateTicketImagen(user, id, imagenUrl) {
        await this.getByIdForManagement(user, id);
        return this.eventosRepository.update(id, { ticket_imagen_url: imagenUrl });
    }
    async remove(user, id) {
        await this.getByIdForManagement(user, id);
        const entradas = await this.eventosRepository.countEntradas(id);
        if (entradas > 0) {
            throw new common_1.BadRequestException('No se puede borrar: el evento tiene entradas emitidas');
        }
        return this.eventosRepository.remove(id);
    }
    async getByIdForManagement(user, id) {
        const evento = await this.eventosRepository.findById(id);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        return evento;
    }
};
exports.EventosService = EventosService;
exports.EventosService = EventosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [eventos_repository_1.EventosRepository])
], EventosService);
//# sourceMappingURL=eventos.service.js.map