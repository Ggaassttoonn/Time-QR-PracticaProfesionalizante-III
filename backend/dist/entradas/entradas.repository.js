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
exports.EntradasRepository = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
let EntradasRepository = class EntradasRepository {
    repo;
    dataSource;
    constructor(repo, dataSource) {
        this.repo = repo;
        this.dataSource = dataSource;
    }
    async create(evento_id, titular_id, ttlHours = 24) {
        return this.dataSource.transaction((em) => this.crearConClient(em, evento_id, titular_id, ttlHours));
    }
    async crearConClient(em, evento_id, titular_id, ttlHours = 24) {
        const evento = await em.findOne(entities_1.EventoEntity, {
            where: { id: evento_id },
            lock: { mode: 'pessimistic_write' },
        });
        if (!evento) {
            throw new Error('EVENTO_NO_ENCONTRADO');
        }
        if (evento.estado !== 'publicado') {
            throw new Error('EVENTO_NO_PUBLICADO');
        }
        if ((evento.entradas_disponibles ?? 0) <= 0) {
            throw new Error('AFORO_COMPLETO');
        }
        await em.update(entities_1.EventoEntity, { id: evento_id }, { entradas_disponibles: () => 'entradas_disponibles - 1' });
        const horas = Math.trunc(Number(ttlHours));
        const resultado = await em
            .createQueryBuilder()
            .insert()
            .into(entities_1.EntradaEntity)
            .values({
            token: () => 'gen_random_uuid()',
            evento_id,
            titular_id,
            expires_at: () => `NOW() + interval '${horas} hours'`,
        })
            .returning('*')
            .execute();
        return (0, raw_rows_1.filaDevuelta)(resultado);
    }
    async findByToken(token) {
        return this.repo.findOne({ where: { token } });
    }
    async findById(id) {
        return this.repo.findOne({ where: { id } });
    }
    async list(filters = {}) {
        const qb = this.repo
            .createQueryBuilder('entrada')
            .orderBy('entrada.created_at', 'DESC');
        if (filters.evento_id) {
            qb.andWhere('entrada.evento_id = :eventoId', {
                eventoId: filters.evento_id,
            });
        }
        if (filters.organizador_id) {
            qb.andWhere('entrada.evento_id IN (SELECT id FROM eventos WHERE organizador_id = :organizadorId)', { organizadorId: filters.organizador_id });
        }
        if (filters.titular_id) {
            qb.andWhere('entrada.titular_id = :titularId', {
                titularId: filters.titular_id,
            });
        }
        if (filters.status) {
            qb.andWhere('entrada.status = :status', { status: filters.status });
        }
        return qb.getMany();
    }
    async listConEventoByTitular(titularId) {
        return this.repo
            .createQueryBuilder('entrada')
            .leftJoinAndSelect('entrada.evento', 'evento')
            .where('entrada.titular_id = :titularId', { titularId })
            .orderBy('entrada.created_at', 'DESC')
            .getMany();
    }
    async countByEvento(evento_id) {
        return this.resumen((qb) => qb.where('entrada.evento_id = :evento_id', { evento_id }));
    }
    async resumenGlobal() {
        return this.resumen(() => undefined);
    }
    async resumen(filtro) {
        const qb = this.repo
            .createQueryBuilder('entrada')
            .select('COUNT(*)::int', 'emitidas')
            .addSelect("COUNT(*) FILTER (WHERE entrada.status = 'valida')::int", 'validas')
            .addSelect("COUNT(*) FILTER (WHERE entrada.status = 'usada')::int", 'usadas')
            .addSelect("COUNT(*) FILTER (WHERE entrada.status = 'expirada')::int", 'expiradas');
        filtro(qb);
        const fila = await qb.getRawOne();
        return fila;
    }
    async marcarUsada(id, operador_id) {
        return this.dataSource.transaction(async (em) => {
            const entrada = await this.bloquear(em, id);
            if (entrada.status === 'usada') {
                await this.registrarAcceso(em, entrada, operador_id, 'usada', 'La entrada ya habia sido usada');
                return { entrada, yaEstabaUsada: true };
            }
            if (entrada.status === 'cancelada') {
                await this.registrarAcceso(em, entrada, operador_id, 'rechazada', 'La entrada esta cancelada');
                return { entrada, yaEstabaUsada: false };
            }
            if (entrada.status === 'expirada' ||
                new Date() > new Date(entrada.expires_at)) {
                if (entrada.status !== 'expirada') {
                    await em.update(entities_1.EntradaEntity, { id }, { status: 'expirada' });
                    entrada.status = 'expirada';
                }
                await this.registrarAcceso(em, entrada, operador_id, 'expirada', 'La entrada esta expirada');
                return { entrada, yaEstabaUsada: false };
            }
            const updated = await this.actualizarYDevolver(em, id, {
                status: 'usada',
                used_at: () => 'NOW()',
            });
            await em
                .createQueryBuilder()
                .update(entities_1.PagoEntity)
                .set({ usado_at: () => 'NOW()' })
                .where("usuario_id = :usuarioId AND evento_id = :eventoId AND estado = 'aprobado' AND usado_at IS NULL", { usuarioId: updated.titular_id, eventoId: updated.evento_id })
                .execute();
            await this.registrarAcceso(em, updated, operador_id, 'aceptada', 'Acceso aceptado');
            return { entrada: updated, yaEstabaUsada: false };
        });
    }
    async cancelar(id) {
        return this.dataSource.transaction((em) => this.cancelarConClient(em, id));
    }
    async cancelarConClient(em, id) {
        const entrada = await this.bloquear(em, id);
        if (entrada.status === 'cancelada') {
            return entrada;
        }
        if (entrada.status === 'usada') {
            throw new Error('ENTRADA_YA_USADA');
        }
        const updated = await this.actualizarYDevolver(em, id, {
            status: 'cancelada',
        });
        await em.update(entities_1.EventoEntity, { id: entrada.evento_id }, { entradas_disponibles: () => 'entradas_disponibles + 1' });
        return updated;
    }
    async expirar(id, operador_id) {
        return this.dataSource.transaction(async (em) => {
            const entrada = await this.bloquear(em, id);
            if (entrada.status === 'usada') {
                await this.registrarAcceso(em, entrada, operador_id, 'usada', 'No se puede expirar una entrada ya usada');
                return { entrada, yaEstabaUsada: true };
            }
            const updated = await this.actualizarYDevolver(em, id, {
                status: 'expirada',
            });
            await this.registrarAcceso(em, updated, operador_id, 'expirada', 'Expiracion manual');
            return { entrada: updated, yaEstabaUsada: false };
        });
    }
    async bloquear(em, id) {
        const entrada = await em.findOne(entities_1.EntradaEntity, {
            where: { id },
            lock: { mode: 'pessimistic_write' },
        });
        if (!entrada) {
            throw new Error('ENTRADA_NO_ENCONTRADA');
        }
        return entrada;
    }
    async actualizarYDevolver(em, id, cambios) {
        const resultado = await em
            .createQueryBuilder()
            .update(entities_1.EntradaEntity)
            .set(cambios)
            .where('id = :id', { id })
            .returning('*')
            .execute();
        return (0, raw_rows_1.filaDevuelta)(resultado);
    }
    async registrarAcceso(em, entrada, operador_id, resultado, detalle) {
        await em.insert(entities_1.AccesoEntity, {
            entrada_id: entrada.id,
            evento_id: entrada.evento_id,
            operador_id,
            resultado,
            detalle,
        });
    }
};
exports.EntradasRepository = EntradasRepository;
exports.EntradasRepository = EntradasRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.EntradaEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.DataSource])
], EntradasRepository);
//# sourceMappingURL=entradas.repository.js.map