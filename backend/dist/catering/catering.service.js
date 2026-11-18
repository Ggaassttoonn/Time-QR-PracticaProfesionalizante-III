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
exports.CateringService = void 0;
const common_1 = require("@nestjs/common");
const catering_repository_1 = require("./catering.repository");
const eventos_repository_1 = require("../eventos/eventos.repository");
const qr_service_1 = require("../qr/qr.service");
const roles_helper_1 = require("../common/helpers/roles.helper");
let CateringService = class CateringService {
    cateringRepository;
    eventosRepository;
    qrService;
    constructor(cateringRepository, eventosRepository, qrService = new qr_service_1.QrService()) {
        this.cateringRepository = cateringRepository;
        this.eventosRepository = eventosRepository;
        this.qrService = qrService;
    }
    async listByEvento(user, eventoId) {
        const evento = await this.getEventoVisible(user, eventoId);
        const soloActivos = !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id);
        const catering = await this.cateringRepository.listByEvento(eventoId, !soloActivos);
        return catering;
    }
    async list(user, eventoId, categoria) {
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
    async create(user, eventoId, dto) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const evento = await this.getEventoParaGestion(user, eventoId);
        if (!evento.tiene_catering) {
            throw new common_1.ConflictException('Este evento no tiene catering habilitado');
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
    async update(user, id, dto) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const catering = await this.cateringRepository.findById(id);
        if (!catering) {
            throw new common_1.NotFoundException('Catering no encontrado');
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
        }
        catch (error) {
            if (error instanceof Error &&
                error.message === 'CATERING_NO_ENCONTRADO') {
                throw new common_1.NotFoundException('Catering no encontrado');
            }
            throw error;
        }
    }
    async remove(user, id) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const catering = await this.cateringRepository.findById(id);
        if (!catering) {
            throw new common_1.NotFoundException('Catering no encontrado');
        }
        await this.getEventoParaGestion(user, catering.evento_id);
        try {
            await this.cateringRepository.remove(id);
        }
        catch (error) {
            if (error instanceof Error &&
                error.message === 'CATERING_NO_ENCONTRADO') {
                throw new common_1.NotFoundException('Catering no encontrado');
            }
            throw error;
        }
        return { id };
    }
    async getById(user, id) {
        const catering = await this.cateringRepository.findById(id);
        if (!catering) {
            throw new common_1.NotFoundException('Catering no encontrado');
        }
        const evento = await this.getEventoVisible(user, catering.evento_id);
        if (!catering.activo && !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.NotFoundException('Catering no encontrado');
        }
        return { catering, evento };
    }
    async getQr(user, id, origin) {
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
    async getQrBuffer(user, id, origin) {
        const { catering } = await this.getById(user, id);
        const url = this.qrService.buildCateringUrl(origin, catering.id);
        return this.qrService.generatePngBuffer(url);
    }
    async validarQr(user, id) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer', 'staff')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const catering = await this.cateringRepository.findById(id);
        if (!catering) {
            throw new common_1.NotFoundException('Catering no encontrado');
        }
        const evento = await this.eventosRepository.findById(catering.evento_id);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id) && user.rol !== 'staff') {
            throw new common_1.ForbiddenException('No autorizado');
        }
        if (evento.estado === 'cancelado') {
            throw new common_1.ConflictException('El evento esta cancelado');
        }
        if (evento.estado !== 'publicado') {
            throw new common_1.ConflictException('El evento no esta publicado');
        }
        if (!catering.activo) {
            throw new common_1.ConflictException('El servicio de catering esta inactivo');
        }
        return {
            valid: true,
            catering,
            eventName: evento.nombre,
            operadorId: user.id,
            validatedAt: new Date().toISOString(),
        };
    }
    async getEventoVisible(user, eventoId) {
        const evento = await this.eventosRepository.findById(eventoId);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (evento.estado !== 'publicado' &&
            !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        return evento;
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
};
exports.CateringService = CateringService;
exports.CateringService = CateringService = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [catering_repository_1.CateringRepository,
        eventos_repository_1.EventosRepository,
        qr_service_1.QrService])
], CateringService);
//# sourceMappingURL=catering.service.js.map