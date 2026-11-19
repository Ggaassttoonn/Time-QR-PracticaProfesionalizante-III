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
exports.AccesosRepository = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../database/entities");
let AccesosRepository = class AccesosRepository {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async listarPorEvento(eventoId) {
        return this.repo
            .createQueryBuilder('a')
            .leftJoin('a.operador', 'u')
            .select('a.id', 'id')
            .addSelect('a.entrada_id', 'entrada_id')
            .addSelect('a.evento_id', 'evento_id')
            .addSelect('a.operador_id', 'operador_id')
            .addSelect('u.email', 'operador_email')
            .addSelect('a.resultado', 'resultado')
            .addSelect('a.detalle', 'detalle')
            .addSelect('a.created_at', 'created_at')
            .where('a.evento_id = :eventoId', { eventoId })
            .orderBy('a.created_at', 'DESC')
            .limit(200)
            .getRawMany();
    }
};
exports.AccesosRepository = AccesosRepository;
exports.AccesosRepository = AccesosRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.AccesoEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], AccesosRepository);
//# sourceMappingURL=accesos.repository.js.map