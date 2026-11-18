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
exports.EstacionamientosRepository = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const pg_1 = require("pg");
const typeorm_2 = require("typeorm");
const domain_types_1 = require("../common/domain.types");
let EstacionamientosRepository = class EstacionamientosRepository {
    pool;
    ormRepo;
    constructor(pool, ormRepo) {
        this.pool = pool;
        this.ormRepo = ormRepo;
    }
    async onModuleInit() {
        try {
            await this.pool.query('ALTER TABLE estacionamientos ADD COLUMN IF NOT EXISTS zonas JSONB');
        }
        catch {
        }
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create(data) {
        if (data.zonas !== undefined) {
            const rows = await this.query(`INSERT INTO estacionamientos (evento_id, nombre, lugar, capacidad, ocupados, precio, estado, zonas)
         VALUES ($1, $2, $3, $4, COALESCE($5, 0), COALESCE($6, 0), COALESCE($7::estacionamiento_estado, 'disponible'), $8::jsonb)
         RETURNING *`, [
                data.evento_id,
                data.nombre,
                data.lugar,
                data.capacidad,
                data.ocupados ?? null,
                data.precio ?? null,
                data.estado ?? null,
                JSON.stringify(data.zonas),
            ]);
            return rows[0];
        }
        const rows = await this.query(`INSERT INTO estacionamientos (evento_id, nombre, lugar, capacidad, ocupados, precio, estado)
       VALUES ($1, $2, $3, $4, COALESCE($5, 0), COALESCE($6, 0), COALESCE($7::estacionamiento_estado, 'disponible'))
       RETURNING *`, [
            data.evento_id,
            data.nombre,
            data.lugar,
            data.capacidad,
            data.ocupados ?? null,
            data.precio ?? null,
            data.estado ?? null,
        ]);
        return rows[0];
    }
    async findById(id) {
        if (this.ormRepo) {
            return this.ormRepo.findOne({ where: { id }, relations: ['evento'] });
        }
        const rows = await this.query('SELECT * FROM estacionamientos WHERE id = $1', [id]);
        return rows[0] ? domain_types_1.Estacionamiento.fromRow(rows[0]) : null;
    }
    async findByIds(ids) {
        if (ids.length === 0)
            return [];
        if (this.ormRepo) {
            return this.ormRepo.find({ where: { id: (0, typeorm_2.In)(ids) } });
        }
        const rows = await this.query('SELECT * FROM estacionamientos WHERE id = ANY($1::uuid[])', [ids]);
        return rows.map((r) => domain_types_1.Estacionamiento.fromRow(r));
    }
    async findByEventoIds(eventoIds) {
        if (eventoIds.length === 0)
            return [];
        if (this.ormRepo) {
            return this.ormRepo.find({ where: { evento_id: (0, typeorm_2.In)(eventoIds) } });
        }
        const rows = await this.query('SELECT * FROM estacionamientos WHERE evento_id = ANY($1::uuid[])', [eventoIds]);
        return rows.map((r) => domain_types_1.Estacionamiento.fromRow(r));
    }
    async list(filters = {}) {
        const conditions = [];
        const values = [];
        if (filters.estado) {
            values.push(filters.estado);
            conditions.push(`estacionamientos.estado = $${values.length}`);
        }
        if (filters.evento_id) {
            values.push(filters.evento_id);
            conditions.push(`estacionamientos.evento_id = $${values.length}`);
        }
        if (filters.search) {
            values.push(`%${filters.search}%`);
            conditions.push(`(estacionamientos.nombre ILIKE $${values.length} OR estacionamientos.lugar ILIKE $${values.length})`);
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const rows = await this.query(`SELECT * FROM estacionamientos
       ${whereClause}
       ORDER BY nombre ASC`, values);
        return rows;
    }
    async update(id, data) {
        const sets = [];
        const values = [];
        if (data.evento_id !== undefined) {
            values.push(data.evento_id);
            sets.push(`evento_id = $${values.length}`);
        }
        if (data.nombre !== undefined) {
            values.push(data.nombre);
            sets.push(`nombre = $${values.length}`);
        }
        if (data.lugar !== undefined) {
            values.push(data.lugar);
            sets.push(`lugar = $${values.length}`);
        }
        if (data.capacidad !== undefined) {
            values.push(data.capacidad);
            sets.push(`capacidad = $${values.length}`);
        }
        if (data.ocupados !== undefined) {
            values.push(data.ocupados);
            sets.push(`ocupados = $${values.length}`);
        }
        if (data.precio !== undefined) {
            values.push(data.precio);
            sets.push(`precio = $${values.length}`);
        }
        if (data.estado !== undefined) {
            values.push(data.estado);
            sets.push(`estado = $${values.length}`);
        }
        if (data.zonas !== undefined) {
            values.push(JSON.stringify(data.zonas));
            sets.push(`zonas = $${values.length}::jsonb`);
        }
        if (sets.length === 0) {
            const actual = await this.findById(id);
            if (!actual) {
                throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
            }
            return actual;
        }
        values.push(id);
        const rows = await this.query(`UPDATE estacionamientos SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`, values);
        if (rows.length === 0) {
            throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
        }
        return rows[0];
    }
    async remove(id) {
        const rows = await this.query('DELETE FROM estacionamientos WHERE id = $1 RETURNING id', [id]);
        if (rows.length === 0) {
            throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
        }
    }
};
exports.EstacionamientosRepository = EstacionamientosRepository;
exports.EstacionamientosRepository = EstacionamientosRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __param(1, (0, common_1.Optional)()),
    __param(1, (0, typeorm_1.InjectRepository)(domain_types_1.Estacionamiento)),
    __metadata("design:paramtypes", [pg_1.Pool,
        typeorm_2.Repository])
], EstacionamientosRepository);
//# sourceMappingURL=estacionamientos.repository.js.map