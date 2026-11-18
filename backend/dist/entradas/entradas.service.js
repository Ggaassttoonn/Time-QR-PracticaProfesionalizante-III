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
exports.EntradasService = void 0;
const common_1 = require("@nestjs/common");
const entradas_repository_1 = require("./entradas.repository");
const eventos_repository_1 = require("../eventos/eventos.repository");
const qr_service_1 = require("../qr/qr.service");
const roles_helper_1 = require("../common/helpers/roles.helper");
let EntradasService = class EntradasService {
    entradasRepository;
    eventosRepository;
    qrService;
    constructor(entradasRepository, eventosRepository, qrService = new qr_service_1.QrService()) {
        this.entradasRepository = entradasRepository;
        this.eventosRepository = eventosRepository;
        this.qrService = qrService;
    }
    async create(user, eventoId) {
        const evento = await this.eventosRepository.findById(eventoId);
        if (evento &&
            !(typeof evento.esGratuito === 'function'
                ? evento.esGratuito()
                : !(Number(evento.precio) > 0)) &&
            !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('Este evento requiere pago; inicia el pago en /eventos/:id/pagos');
        }
        try {
            return await this.entradasRepository.create(eventoId, user.id);
        }
        catch (error) {
            if (error instanceof Error) {
                if (error.message === 'AFORO_COMPLETO') {
                    throw new common_1.ConflictException('El evento alcanzo el aforo');
                }
                if (error.message === 'EVENTO_NO_PUBLICADO') {
                    throw new common_1.ForbiddenException('El evento no esta publicado');
                }
                if (error.message === 'EVENTO_NO_ENCONTRADO') {
                    throw new common_1.NotFoundException('Evento no encontrado');
                }
            }
            if (typeof error === 'object' &&
                error !== null &&
                error.code === '23514') {
                throw new common_1.ConflictException('El evento alcanzo el aforo');
            }
            throw error;
        }
    }
    async list(user, eventoId, status) {
        if (eventoId) {
            const evento = await this.eventosRepository.findById(eventoId);
            if (!evento) {
                throw new common_1.NotFoundException('Evento no encontrado');
            }
            if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
                throw new common_1.ForbiddenException('No autorizado');
            }
        }
        const entradas = await this.entradasRepository.list({
            evento_id: eventoId,
            status,
            organizador_id: (0, roles_helper_1.isAdmin)(user) ? undefined : user.id,
        });
        const stats = eventoId
            ? await this.entradasRepository.countByEvento(eventoId)
            : null;
        return { entradas, stats };
    }
    async findByToken(token) {
        const entrada = await this.entradasRepository.findByToken(token);
        if (!entrada) {
            throw new common_1.NotFoundException('Entrada no encontrada');
        }
        const evento = await this.eventosRepository.findById(entrada.evento_id);
        return {
            ...entrada,
            eventName: evento?.nombre ?? '',
            eventLugar: evento?.lugar ?? '',
            eventDireccion: evento?.direccion ?? '',
        };
    }
    async usar(user, token) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer', 'staff')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const entrada = await this.entradasRepository.findByToken(token);
        if (!entrada) {
            throw new common_1.NotFoundException('Entrada no encontrada');
        }
        const evento = await this.eventosRepository.findById(entrada.evento_id);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        const puedeValidar = typeof user.puedeValidarEntradas === 'function'
            ? user.puedeValidarEntradas(evento.organizador_id)
            : (0, roles_helper_1.canManageEvent)(user, evento.organizador_id) || user.rol === 'staff';
        if (!puedeValidar) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const estaCancelado = typeof evento.estaCancelado === 'function'
            ? evento.estaCancelado()
            : evento.estado === 'cancelado';
        if (estaCancelado) {
            throw new common_1.ConflictException('El evento esta cancelado');
        }
        const { entrada: actualizada } = await this.entradasRepository.marcarUsada(entrada.id, user.id);
        return {
            ...actualizada,
            eventName: evento.nombre,
            eventLugar: evento.lugar ?? '',
            eventDireccion: evento.direccion ?? '',
        };
    }
    async expirar(user, token) {
        if (!(0, roles_helper_1.hasRole)(user, 'admin', 'organizer')) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const entrada = await this.entradasRepository.findByToken(token);
        if (!entrada) {
            throw new common_1.NotFoundException('Entrada no encontrada');
        }
        const evento = await this.eventosRepository.findById(entrada.evento_id);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const { entrada: actualizada, yaEstabaUsada } = await this.entradasRepository.expirar(entrada.id, user.id);
        if (yaEstabaUsada) {
            throw new common_1.ConflictException('La entrada ya fue usada');
        }
        return {
            ...actualizada,
            eventName: evento.nombre,
            eventLugar: evento.lugar ?? '',
            eventDireccion: evento.direccion ?? '',
        };
    }
    async generarQr(token, origin) {
        const entrada = await this.findByToken(token);
        const url = this.qrService.buildEntradaUrl(origin, entrada.token);
        const [qrDataUrl, svg] = await Promise.all([
            this.qrService.generateDataUrl(url),
            this.qrService.generateSvg(url),
        ]);
        return {
            entrada,
            token: entrada.token,
            status: entrada.status,
            eventName: entrada.eventName,
            url,
            qrDataUrl,
            svg,
        };
    }
    async generarQrBuffer(token, origin) {
        const entrada = await this.findByToken(token);
        const url = this.qrService.buildEntradaUrl(origin, entrada.token);
        return this.qrService.generatePngBuffer(url);
    }
};
exports.EntradasService = EntradasService;
exports.EntradasService = EntradasService = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [entradas_repository_1.EntradasRepository,
        eventos_repository_1.EventosRepository,
        qr_service_1.QrService])
], EntradasService);
//# sourceMappingURL=entradas.service.js.map