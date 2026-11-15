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
const pg_1 = require("pg");
const database_1 = require("../config/database");
let EntradasRepository = class EntradasRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create(evento_id, titular_id, ttlHours = 24) {
        return (0, database_1.transaction)(this.pool, (client) => this.crearConClient(client, evento_id, titular_id, ttlHours));
    }
    async crearConClient(client, evento_id, titular_id, ttlHours = 24) {
        const evento = await client.query('SELECT entradas_disponibles, estado FROM eventos WHERE id = $1 FOR UPDATE', [
            evento_id,
        ]);
        if (evento.rows.length === 0) {
            throw new Error('EVENTO_NO_ENCONTRADO');
        }
        if (evento.rows[0].estado !== 'publicado') {
            throw new Error('EVENTO_NO_PUBLICADO');
        }
        const disponibles = evento.rows[0].entradas_disponibles;
        if (disponibles <= 0) {
            throw new Error('AFORO_COMPLETO');
        }
        await client.query('UPDATE eventos SET entradas_disponibles = entradas_disponibles - 1 WHERE id = $1', [evento_id]);
        const result = await client.query(`INSERT INTO entradas (token, evento_id, titular_id, expires_at)
       VALUES (gen_random_uuid(), $1, $2, NOW() + ($3 * interval '1 hour'))
       RETURNING *`, [evento_id, titular_id, ttlHours]);
        return result.rows[0];
    }
    async findByToken(token) {
        const rows = await this.query('SELECT * FROM entradas WHERE token = $1', [token]);
        return rows[0] ?? null;
    }
    async findById(id) {
        const rows = await this.query('SELECT * FROM entradas WHERE id = $1', [id]);
        return rows[0] ?? null;
    }
    async list(filters = {}) {
        const conditions = [];
        const values = [];
        if (filters.evento_id) {
            values.push(filters.evento_id);
            conditions.push(`evento_id = $${values.length}`);
        }
        if (filters.organizador_id) {
            values.push(filters.organizador_id);
            conditions.push(`evento_id IN (SELECT id FROM eventos WHERE organizador_id = $${values.length})`);
        }
        if (filters.titular_id) {
            values.push(filters.titular_id);
            conditions.push(`titular_id = $${values.length}`);
        }
        if (filters.status) {
            values.push(filters.status);
            conditions.push(`status = $${values.length}`);
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const rows = await this.query(`SELECT * FROM entradas ${whereClause} ORDER BY created_at DESC`, values);
        return rows;
    }
    async countByEvento(evento_id) {
        const rows = await this.query(`SELECT
         COUNT(*)::int AS emitidas,
         COUNT(*) FILTER (WHERE status = 'valida')::int AS validas,
         COUNT(*) FILTER (WHERE status = 'usada')::int AS usadas,
         COUNT(*) FILTER (WHERE status = 'expirada')::int AS expiradas
       FROM entradas WHERE evento_id = $1`, [evento_id]);
        return rows[0];
    }
    async marcarUsada(id, operador_id) {
        return (0, database_1.transaction)(this.pool, async (client) => {
            const entradaRes = await client.query('SELECT * FROM entradas WHERE id = $1 FOR UPDATE', [id]);
            if (entradaRes.rows.length === 0) {
                throw new Error('ENTRADA_NO_ENCONTRADA');
            }
            const entrada = entradaRes.rows[0];
            if (entrada.status === 'usada') {
                await client.query(`INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
           VALUES ($1, $2, $3, 'usada', 'La entrada ya habia sido usada')`, [entrada.id, entrada.evento_id, operador_id]);
                return { entrada, yaEstabaUsada: true };
            }
            if (entrada.status === 'cancelada') {
                await client.query(`INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
           VALUES ($1, $2, $3, 'rechazada', 'La entrada esta cancelada')`, [entrada.id, entrada.evento_id, operador_id]);
                return { entrada, yaEstabaUsada: false };
            }
            if (entrada.status === 'expirada' ||
                new Date() > new Date(entrada.expires_at)) {
                if (entrada.status !== 'expirada') {
                    await client.query(`UPDATE entradas SET status = 'expirada' WHERE id = $1`, [id]);
                    entrada.status = 'expirada';
                }
                await client.query(`INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
           VALUES ($1, $2, $3, 'expirada', 'La entrada esta expirada')`, [entrada.id, entrada.evento_id, operador_id]);
                return { entrada, yaEstabaUsada: false };
            }
            const updateRes = await client.query(`UPDATE entradas SET status = 'usada', used_at = NOW() WHERE id = $1 RETURNING *`, [id]);
            const updated = updateRes.rows[0];
            await client.query(`UPDATE pagos SET usado_at = NOW()
         WHERE usuario_id = $1
           AND evento_id = $2
           AND estado = 'aprobado'
           AND usado_at IS NULL`, [updated.titular_id, updated.evento_id]);
            await client.query(`INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
         VALUES ($1, $2, $3, 'aceptada', 'Acceso aceptado')`, [updated.id, updated.evento_id, operador_id]);
            return { entrada: updated, yaEstabaUsada: false };
        });
    }
    async cancelar(id) {
        return (0, database_1.transaction)(this.pool, (client) => this.cancelarConClient(client, id));
    }
    async cancelarConClient(client, id) {
        const entradaRes = await client.query('SELECT * FROM entradas WHERE id = $1 FOR UPDATE', [id]);
        if (entradaRes.rows.length === 0) {
            throw new Error('ENTRADA_NO_ENCONTRADA');
        }
        const entrada = entradaRes.rows[0];
        if (entrada.status === 'cancelada') {
            return entrada;
        }
        if (entrada.status === 'usada') {
            throw new Error('ENTRADA_YA_USADA');
        }
        const updateRes = await client.query(`UPDATE entradas SET status = 'cancelada' WHERE id = $1 RETURNING *`, [id]);
        await client.query('UPDATE eventos SET entradas_disponibles = entradas_disponibles + 1 WHERE id = $1', [entrada.evento_id]);
        return updateRes.rows[0];
    }
    async expirar(id, operador_id) {
        return (0, database_1.transaction)(this.pool, async (client) => {
            const entradaRes = await client.query('SELECT * FROM entradas WHERE id = $1 FOR UPDATE', [id]);
            if (entradaRes.rows.length === 0) {
                throw new Error('ENTRADA_NO_ENCONTRADA');
            }
            const entrada = entradaRes.rows[0];
            if (entrada.status === 'usada') {
                await client.query(`INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
           VALUES ($1, $2, $3, 'usada', 'No se puede expirar una entrada ya usada')`, [entrada.id, entrada.evento_id, operador_id]);
                return { entrada, yaEstabaUsada: true };
            }
            const updateRes = await client.query(`UPDATE entradas SET status = 'expirada' WHERE id = $1 RETURNING *`, [id]);
            const updated = updateRes.rows[0];
            await client.query(`INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
         VALUES ($1, $2, $3, 'expirada', 'Expiracion manual')`, [updated.id, updated.evento_id, operador_id]);
            return { entrada: updated, yaEstabaUsada: false };
        });
    }
};
exports.EntradasRepository = EntradasRepository;
exports.EntradasRepository = EntradasRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], EntradasRepository);
//# sourceMappingURL=entradas.repository.js.map