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
const typeorm_2 = require("typeorm");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
let EstacionamientosRepository = class EstacionamientosRepository {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async create(data) {
        const estacionamiento = this.repo.create({
            evento_id: data.evento_id,
            nombre: data.nombre,
            lugar: data.lugar,
            capacidad: data.capacidad,
            ocupados: data.ocupados ?? 0,
            precio: data.precio ?? 0,
            estado: data.estado ?? 'disponible',
            zonas: data.zonas,
        });
        return this.repo.save(estacionamiento);
    }
    async findById(id) {
        return this.repo.findOne({ where: { id }, relations: ['evento'] });
    }
    async findByIds(ids) {
        if (ids.length === 0)
            return [];
        return this.repo.find({ where: { id: (0, typeorm_2.In)(ids) } });
    }
    async findByEventoIds(eventoIds) {
        if (eventoIds.length === 0)
            return [];
        return this.repo.find({ where: { evento_id: (0, typeorm_2.In)(eventoIds) } });
    }
    async list(filters = {}) {
        const qb = this.repo
            .createQueryBuilder('estacionamientos')
            .orderBy('estacionamientos.nombre', 'ASC');
        if (filters.estado) {
            qb.andWhere('estacionamientos.estado = :estado', {
                estado: filters.estado,
            });
        }
        if (filters.evento_id) {
            qb.andWhere('estacionamientos.evento_id = :eventoId', {
                eventoId: filters.evento_id,
            });
        }
        if (filters.search) {
            qb.andWhere('(estacionamientos.nombre ILIKE :busqueda OR estacionamientos.lugar ILIKE :busqueda)', { busqueda: `%${filters.search}%` });
        }
        return qb.getMany();
    }
    async update(id, data) {
        const cambios = {};
        if (data.evento_id !== undefined)
            cambios.evento_id = data.evento_id;
        if (data.nombre !== undefined)
            cambios.nombre = data.nombre;
        if (data.lugar !== undefined)
            cambios.lugar = data.lugar;
        if (data.capacidad !== undefined)
            cambios.capacidad = data.capacidad;
        if (data.ocupados !== undefined)
            cambios.ocupados = data.ocupados;
        if (data.precio !== undefined)
            cambios.precio = data.precio;
        if (data.estado !== undefined)
            cambios.estado = data.estado;
        if (data.zonas !== undefined)
            cambios.zonas = data.zonas;
        if (Object.keys(cambios).length === 0) {
            const actual = await this.findById(id);
            if (!actual)
                throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
            return actual;
        }
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.EstacionamientoEntity)
            .set(cambios)
            .where('id = :id', { id })
            .returning('*')
            .execute();
        const fila = (0, raw_rows_1.primeraFila)(resultado);
        if (!fila)
            throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
        return fila;
    }
    async remove(id) {
        const resultado = await this.repo.delete({ id });
        if (!resultado.affected)
            throw new Error('ESTACIONAMIENTO_NO_ENCONTRADO');
    }
};
exports.EstacionamientosRepository = EstacionamientosRepository;
exports.EstacionamientosRepository = EstacionamientosRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.EstacionamientoEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], EstacionamientosRepository);
//# sourceMappingURL=estacionamientos.repository.js.map