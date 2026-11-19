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
exports.StatsService = void 0;
const common_1 = require("@nestjs/common");
const eventos_repository_1 = require("../eventos/eventos.repository");
const entradas_repository_1 = require("../entradas/entradas.repository");
const roles_helper_1 = require("../common/helpers/roles.helper");
const accesos_repository_1 = require("./accesos.repository");
function asistencia(emitidas, usadas) {
    return emitidas > 0 ? Math.round((usadas / emitidas) * 1000) / 10 : 0;
}
let StatsService = class StatsService {
    eventosRepository;
    entradasRepository;
    accesosRepository;
    constructor(eventosRepository, entradasRepository, accesosRepository) {
        this.eventosRepository = eventosRepository;
        this.entradasRepository = entradasRepository;
        this.accesosRepository = accesosRepository;
    }
    async getEventoStats(user, eventoId) {
        const evento = await this.eventosRepository.findById(eventoId);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const s = await this.entradasRepository.countByEvento(eventoId);
        return { ...s, asistenciaPct: asistencia(s.emitidas, s.usadas) };
    }
    async getEventoAccesos(user, eventoId) {
        const evento = await this.eventosRepository.findById(eventoId);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const accesos = await this.accesosRepository.listarPorEvento(eventoId);
        return { accesos };
    }
    async getGlobalStats() {
        const [e, eventos] = await Promise.all([
            this.entradasRepository.resumenGlobal(),
            this.eventosRepository.conteoGlobal(),
        ]);
        return {
            ...e,
            asistenciaPct: asistencia(e.emitidas, e.usadas),
            eventosActivos: eventos.activos,
            totalEventos: eventos.total,
        };
    }
};
exports.StatsService = StatsService;
exports.StatsService = StatsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [eventos_repository_1.EventosRepository,
        entradas_repository_1.EntradasRepository,
        accesos_repository_1.AccesosRepository])
], StatsService);
//# sourceMappingURL=stats.service.js.map