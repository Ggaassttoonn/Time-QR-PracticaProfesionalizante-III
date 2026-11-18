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
exports.CateringRepository = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const pg_1 = require("pg");
const typeorm_2 = require("typeorm");
const domain_types_1 = require("../common/domain.types");
let CateringRepository = class CateringRepository {
    pool;
    ormRepo;
    constructor(pool, ormRepo) {
        this.pool = pool;
        this.ormRepo = ormRepo;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create(evento_id, data) {
        const rows = await this.query(`INSERT INTO catering (evento_id, categoria, nombre, descripcion, precio, activo, imagen_url)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6, true), $7)
       RETURNING *`, [
            evento_id,
            data.categoria,
            data.nombre,
            data.descripcion ?? null,
            data.precio,
            data.activo ?? null,
            data.imagen_url ?? null,
        ]);
        return rows[0];
    }
    async findById(id) {
        if (this.ormRepo) {
            return this.ormRepo.findOne({ where: { id }, relations: ['evento'] });
        }
        const rows = await this.query('SELECT * FROM catering WHERE id = $1', [id]);
        return rows[0] ? domain_types_1.Catering.fromRow(rows[0]) : null;
    }
    async findByIds(ids) {
        if (ids.length === 0)
            return [];
        if (this.ormRepo) {
            return this.ormRepo.find({ where: { id: (0, typeorm_2.In)(ids) } });
        }
        const rows = await this.query('SELECT * FROM catering WHERE id = ANY($1::uuid[])', [ids]);
        return rows.map((r) => domain_types_1.Catering.fromRow(r));
    }
    async listByEvento(evento_id, includeInactive = false) {
        const rows = await this.query(`SELECT * FROM catering
       WHERE evento_id = $1 ${includeInactive ? '' : 'AND activo = true'}
       ORDER BY categoria ASC, nombre ASC`, [evento_id]);
        return rows;
    }
    async list(filters = {}) {
        const conditions = [];
        const values = [];
        if (filters.evento_id) {
            values.push(filters.evento_id);
            conditions.push(`catering.evento_id = $${values.length}`);
        }
        if (filters.categoria) {
            values.push(filters.categoria);
            conditions.push(`catering.categoria = $${values.length}`);
        }
        if (filters.rol === 'participant' || filters.rol === 'staff') {
            values.push('publicado');
            conditions.push(`eventos.estado = $${values.length}`);
            conditions.push('catering.activo = true');
        }
        else if (filters.rol === 'organizer' && filters.organizador_id) {
            values.push('publicado');
            conditions.push(`(eventos.estado = $${values.length} OR eventos.organizador_id = $${values.length + 1})`);
            values.push(filters.organizador_id);
            conditions.push(`(catering.activo = true OR eventos.organizador_id = $${values.length})`);
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const rows = await this.query(`SELECT catering.* FROM catering
       JOIN eventos ON eventos.id = catering.evento_id
       ${whereClause}
       ORDER BY catering.created_at DESC`, values);
        return rows;
    }
    async update(id, data) {
        const sets = [];
        const values = [];
        if (data.categoria !== undefined) {
            values.push(data.categoria);
            sets.push(`categoria = $${values.length}`);
        }
        if (data.nombre !== undefined) {
            values.push(data.nombre);
            sets.push(`nombre = $${values.length}`);
        }
        if (data.descripcion !== undefined) {
            values.push(data.descripcion);
            sets.push(`descripcion = $${values.length}`);
        }
        if (data.precio !== undefined) {
            values.push(data.precio);
            sets.push(`precio = $${values.length}`);
        }
        if (data.activo !== undefined) {
            values.push(data.activo);
            sets.push(`activo = $${values.length}`);
        }
        if (data.imagen_url !== undefined) {
            values.push(data.imagen_url);
            sets.push(`imagen_url = $${values.length}`);
        }
        if (sets.length === 0) {
            const actual = await this.findById(id);
            if (!actual) {
                throw new Error('CATERING_NO_ENCONTRADO');
            }
            return actual;
        }
        values.push(id);
        const rows = await this.query(`UPDATE catering SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`, values);
        if (rows.length === 0) {
            throw new Error('CATERING_NO_ENCONTRADO');
        }
        return rows[0];
    }
    async remove(id) {
        const rows = await this.query('DELETE FROM catering WHERE id = $1 RETURNING id', [id]);
        if (rows.length === 0) {
            throw new Error('CATERING_NO_ENCONTRADO');
        }
    }
};
exports.CateringRepository = CateringRepository;
exports.CateringRepository = CateringRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __param(1, (0, common_1.Optional)()),
    __param(1, (0, typeorm_1.InjectRepository)(domain_types_1.Catering)),
    __metadata("design:paramtypes", [pg_1.Pool,
        typeorm_2.Repository])
], CateringRepository);
//# sourceMappingURL=catering.repository.js.map