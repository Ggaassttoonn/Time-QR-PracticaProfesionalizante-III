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
exports.StatsService = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const eventos_repository_1 = require("../eventos/eventos.repository");
const roles_helper_1 = require("../common/helpers/roles.helper");
let StatsService = class StatsService {
    pool;
    eventosRepository;
    constructor(pool, eventosRepository) {
        this.pool = pool;
        this.eventosRepository = eventosRepository;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async getEventoStats(user, eventoId) {
        const evento = await this.eventosRepository.findById(eventoId);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const rows = await this.query(`SELECT
         COUNT(*)::int AS emitidas,
         COUNT(*) FILTER (WHERE status = 'valida')::int AS validas,
         COUNT(*) FILTER (WHERE status = 'usada')::int AS usadas,
         COUNT(*) FILTER (WHERE status = 'expirada')::int AS expiradas
       FROM entradas WHERE evento_id = $1`, [eventoId]);
        const s = rows[0];
        const asistenciaPct = s.emitidas > 0 ? Math.round((s.usadas / s.emitidas) * 1000) / 10 : 0;
        return { ...s, asistenciaPct };
    }
    async getEventoAccesos(user, eventoId) {
        const evento = await this.eventosRepository.findById(eventoId);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (!(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        const accesos = await this.query(`SELECT a.id, a.entrada_id, a.evento_id, a.operador_id,
              u.email AS operador_email, a.resultado, a.detalle, a.created_at
       FROM accesos a
       LEFT JOIN usuarios u ON u.id = a.operador_id
       WHERE a.evento_id = $1
       ORDER BY a.created_at DESC
       LIMIT 200`, [eventoId]);
        return { accesos };
    }
    async getGlobalStats() {
        const [entradas, eventos] = await Promise.all([
            this.query(`SELECT
           COUNT(*)::int AS emitidas,
           COUNT(*) FILTER (WHERE status = 'valida')::int AS validas,
           COUNT(*) FILTER (WHERE status = 'usada')::int AS usadas,
           COUNT(*) FILTER (WHERE status = 'expirada')::int AS expiradas
         FROM entradas`),
            this.query(`SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE estado = 'publicado' AND fecha_hora >= NOW())::int AS activos
         FROM eventos`),
        ]);
        const e = entradas[0];
        const asistenciaPct = e.emitidas > 0 ? Math.round((e.usadas / e.emitidas) * 1000) / 10 : 0;
        return {
            ...e,
            asistenciaPct,
            eventosActivos: eventos[0]?.activos ?? 0,
            totalEventos: eventos[0]?.total ?? 0,
        };
    }
};
exports.StatsService = StatsService;
exports.StatsService = StatsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool,
        eventos_repository_1.EventosRepository])
], StatsService);
//# sourceMappingURL=stats.service.js.map