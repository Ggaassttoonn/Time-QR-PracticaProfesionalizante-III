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
const typeorm_2 = require("typeorm");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
let CateringRepository = class CateringRepository {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async create(evento_id, data) {
        const item = this.repo.create({
            evento_id,
            categoria: data.categoria,
            nombre: data.nombre,
            descripcion: data.descripcion ?? null,
            precio: data.precio,
            activo: data.activo ?? true,
            imagen_url: data.imagen_url ?? null,
        });
        return this.repo.save(item);
    }
    async findById(id) {
        return this.repo.findOne({ where: { id }, relations: ['evento'] });
    }
    async findByIds(ids) {
        if (ids.length === 0)
            return [];
        return this.repo.find({ where: { id: (0, typeorm_2.In)(ids) } });
    }
    async listByEvento(evento_id, includeInactive = false) {
        return this.repo.find({
            where: includeInactive ? { evento_id } : { evento_id, activo: true },
            order: { categoria: 'ASC', nombre: 'ASC' },
        });
    }
    async list(filters = {}) {
        const qb = this.repo
            .createQueryBuilder('catering')
            .innerJoin('catering.evento', 'eventos')
            .orderBy('catering.created_at', 'DESC');
        if (filters.evento_id) {
            qb.andWhere('catering.evento_id = :eventoId', {
                eventoId: filters.evento_id,
            });
        }
        if (filters.categoria) {
            qb.andWhere('catering.categoria = :categoria', {
                categoria: filters.categoria,
            });
        }
        if (filters.rol === 'participant' || filters.rol === 'staff') {
            qb.andWhere('eventos.estado = :publicado', { publicado: 'publicado' });
            qb.andWhere('catering.activo = true');
        }
        else if (filters.rol === 'organizer' && filters.organizador_id) {
            qb.andWhere('(eventos.estado = :publicado OR eventos.organizador_id = :organizadorId)', { publicado: 'publicado', organizadorId: filters.organizador_id });
            qb.andWhere('(catering.activo = true OR eventos.organizador_id = :organizadorId)', { organizadorId: filters.organizador_id });
        }
        return qb.getMany();
    }
    async update(id, data) {
        const cambios = {};
        if (data.categoria !== undefined)
            cambios.categoria = data.categoria;
        if (data.nombre !== undefined)
            cambios.nombre = data.nombre;
        if (data.descripcion !== undefined)
            cambios.descripcion = data.descripcion;
        if (data.precio !== undefined)
            cambios.precio = data.precio;
        if (data.activo !== undefined)
            cambios.activo = data.activo;
        if (data.imagen_url !== undefined)
            cambios.imagen_url = data.imagen_url;
        if (Object.keys(cambios).length === 0) {
            const actual = await this.findById(id);
            if (!actual)
                throw new Error('CATERING_NO_ENCONTRADO');
            return actual;
        }
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.CateringEntity)
            .set(cambios)
            .where('id = :id', { id })
            .returning('*')
            .execute();
        const fila = (0, raw_rows_1.primeraFila)(resultado);
        if (!fila)
            throw new Error('CATERING_NO_ENCONTRADO');
        return fila;
    }
    async remove(id) {
        const resultado = await this.repo.delete({ id });
        if (!resultado.affected)
            throw new Error('CATERING_NO_ENCONTRADO');
    }
};
exports.CateringRepository = CateringRepository;
exports.CateringRepository = CateringRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.CateringEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], CateringRepository);
//# sourceMappingURL=catering.repository.js.map