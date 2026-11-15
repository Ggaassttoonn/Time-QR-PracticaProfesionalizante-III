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
exports.EventosRepository = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
let EventosRepository = class EventosRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create(input) {
        const rows = await this.query(`INSERT INTO eventos (organizador_id, nombre, descripcion, lugar, direccion, fecha_hora, entradas_disponibles, imagen_url, ticket_imagen_url, precio, tiene_catering, tiene_estacionamiento)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, COALESCE($11, false), COALESCE($12, false))
       RETURNING *, entradas_disponibles AS aforo`, [
            input.organizador_id,
            input.nombre,
            input.descripcion ?? null,
            input.lugar,
            input.direccion ?? null,
            input.fecha_hora,
            input.entradas_disponibles ?? input.aforo ?? 0,
            input.imagen_url ?? null,
            input.ticket_imagen_url ?? null,
            input.precio ?? 0,
            input.tiene_catering ?? null,
            input.tiene_estacionamiento ?? null,
        ]);
        return rows[0];
    }
    async findById(id) {
        const rows = await this.query('SELECT *, entradas_disponibles AS aforo FROM eventos WHERE id = $1', [id]);
        return rows[0] ?? null;
    }
    async list(filters = {}) {
        const conditions = [];
        const values = [];
        if (filters.estado) {
            values.push(filters.estado);
            conditions.push(`estado = $${values.length}`);
        }
        if (filters.rol === 'participant' || filters.rol === 'staff') {
            values.push('publicado');
            conditions.push(`estado = $${values.length}`);
        }
        else if (filters.rol === 'organizer' && filters.organizador_id) {
            values.push('publicado');
            values.push(filters.organizador_id);
            conditions.push(`(estado = $${values.length - 1} OR organizador_id = $${values.length})`);
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const rows = await this.query(`SELECT *, entradas_disponibles AS aforo FROM eventos ${whereClause} ORDER BY fecha_hora ASC`, values);
        return rows;
    }
    async update(id, input) {
        const sets = [];
        const values = [];
        if (input.nombre !== undefined) {
            values.push(input.nombre);
            sets.push(`nombre = $${values.length}`);
        }
        if (input.descripcion !== undefined) {
            values.push(input.descripcion);
            sets.push(`descripcion = $${values.length}`);
        }
        if (input.lugar !== undefined) {
            values.push(input.lugar);
            sets.push(`lugar = $${values.length}`);
        }
        if (input.direccion !== undefined) {
            values.push(input.direccion);
            sets.push(`direccion = $${values.length}`);
        }
        if (input.fecha_hora !== undefined) {
            values.push(input.fecha_hora);
            sets.push(`fecha_hora = $${values.length}`);
        }
        const entradas = input.entradas_disponibles ?? input.aforo;
        if (entradas !== undefined) {
            values.push(entradas);
            sets.push(`entradas_disponibles = $${values.length}`);
        }
        if (input.imagen_url !== undefined) {
            values.push(input.imagen_url);
            sets.push(`imagen_url = $${values.length}`);
        }
        if (input.ticket_imagen_url !== undefined) {
            values.push(input.ticket_imagen_url);
            sets.push(`ticket_imagen_url = $${values.length}`);
        }
        if (input.precio !== undefined) {
            values.push(input.precio);
            sets.push(`precio = $${values.length}`);
        }
        if (input.tiene_catering !== undefined) {
            values.push(input.tiene_catering);
            sets.push(`tiene_catering = $${values.length}`);
        }
        if (input.tiene_estacionamiento !== undefined) {
            values.push(input.tiene_estacionamiento);
            sets.push(`tiene_estacionamiento = $${values.length}`);
        }
        if (sets.length === 0)
            return this.findById(id);
        values.push(id);
        const rows = await this.query(`UPDATE eventos SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *, entradas_disponibles AS aforo`, values);
        return rows[0] ?? null;
    }
    async updateEstado(id, estado) {
        const rows = await this.query('UPDATE eventos SET estado = $1 WHERE id = $2 RETURNING *', [estado, id]);
        return rows[0] ?? null;
    }
    async remove(id) {
        const rows = await this.query('DELETE FROM eventos WHERE id = $1 RETURNING *', [id]);
        return rows[0] ?? null;
    }
    async countEntradas(eventoId) {
        const rows = await this.query('SELECT COUNT(*)::text AS count FROM entradas WHERE evento_id = $1', [eventoId]);
        return Number(rows[0]?.count ?? 0);
    }
};
exports.EventosRepository = EventosRepository;
exports.EventosRepository = EventosRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], EventosRepository);
//# sourceMappingURL=eventos.repository.js.map