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
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
function conAforo(evento) {
    return Object.assign(evento, { aforo: evento.entradas_disponibles });
}
let EventosRepository = class EventosRepository {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async create(input) {
        const evento = this.repo.create({
            organizador_id: input.organizador_id,
            nombre: input.nombre,
            descripcion: input.descripcion ?? null,
            lugar: input.lugar,
            direccion: input.direccion ?? null,
            fecha_hora: input.fecha_hora,
            entradas_disponibles: input.entradas_disponibles ?? input.aforo ?? 0,
            imagen_url: input.imagen_url ?? null,
            ticket_imagen_url: input.ticket_imagen_url ?? null,
            precio: input.precio ?? 0,
            tiene_catering: input.tiene_catering ?? false,
            tiene_estacionamiento: input.tiene_estacionamiento ?? false,
        });
        return conAforo(await this.repo.save(evento));
    }
    async findById(id) {
        const evento = await this.repo.findOne({ where: { id } });
        return evento ? conAforo(evento) : null;
    }
    async list(filters = {}) {
        const qb = this.repo.createQueryBuilder('e').orderBy('e.fecha_hora', 'ASC');
        if (filters.estado) {
            qb.andWhere('e.estado = :estado', { estado: filters.estado });
        }
        if (filters.rol === 'participant' || filters.rol === 'staff') {
            qb.andWhere('e.estado = :publicado', { publicado: 'publicado' });
        }
        else if (filters.rol === 'organizer' && filters.organizador_id) {
            qb.andWhere('(e.estado = :publicado OR e.organizador_id = :organizadorId)', { publicado: 'publicado', organizadorId: filters.organizador_id });
        }
        const eventos = await qb.getMany();
        return eventos.map(conAforo);
    }
    async update(id, input) {
        const cambios = {};
        if (input.nombre !== undefined)
            cambios.nombre = input.nombre;
        if (input.descripcion !== undefined)
            cambios.descripcion = input.descripcion;
        if (input.lugar !== undefined)
            cambios.lugar = input.lugar;
        if (input.direccion !== undefined)
            cambios.direccion = input.direccion;
        if (input.fecha_hora !== undefined)
            cambios.fecha_hora = input.fecha_hora;
        const entradas = input.entradas_disponibles ?? input.aforo;
        if (entradas !== undefined)
            cambios.entradas_disponibles = entradas;
        if (input.imagen_url !== undefined)
            cambios.imagen_url = input.imagen_url;
        if (input.ticket_imagen_url !== undefined)
            cambios.ticket_imagen_url = input.ticket_imagen_url;
        if (input.precio !== undefined)
            cambios.precio = input.precio;
        if (input.tiene_catering !== undefined)
            cambios.tiene_catering = input.tiene_catering;
        if (input.tiene_estacionamiento !== undefined)
            cambios.tiene_estacionamiento = input.tiene_estacionamiento;
        if (Object.keys(cambios).length === 0)
            return this.findById(id);
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.EventoEntity)
            .set(cambios)
            .where('id = :id', { id })
            .returning('*')
            .execute();
        const fila = (0, raw_rows_1.primeraFila)(resultado);
        return fila ? conAforo(fila) : null;
    }
    async updateEstado(id, estado) {
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.EventoEntity)
            .set({ estado })
            .where('id = :id', { id })
            .returning('*')
            .execute();
        const fila = (0, raw_rows_1.primeraFila)(resultado);
        return fila ? conAforo(fila) : null;
    }
    async remove(id) {
        const resultado = await this.repo
            .createQueryBuilder()
            .delete()
            .from(entities_1.EventoEntity)
            .where('id = :id', { id })
            .returning('*')
            .execute();
        const fila = (0, raw_rows_1.primeraFila)(resultado);
        return fila ? conAforo(fila) : null;
    }
    async conteoGlobal() {
        const fila = await this.repo
            .createQueryBuilder('e')
            .select('COUNT(*)::int', 'total')
            .addSelect("COUNT(*) FILTER (WHERE e.estado = 'publicado' AND e.fecha_hora >= NOW())::int", 'activos')
            .getRawOne();
        return fila;
    }
    async countEntradas(eventoId) {
        return this.repo.manager.getRepository(entities_1.EntradaEntity).count({
            where: { evento_id: eventoId },
        });
    }
};
exports.EventosRepository = EventosRepository;
exports.EventosRepository = EventosRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.EventoEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], EventosRepository);
//# sourceMappingURL=eventos.repository.js.map