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
exports.UsersRepository = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const uuid_helper_1 = require("../common/helpers/uuid.helper");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
let UsersRepository = class UsersRepository {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async findByEmail(email) {
        return this.repo.findOne({
            where: { email: email.toLowerCase(), activo: true },
        });
    }
    async findByEmailIncludingInactive(email) {
        return this.repo.findOne({ where: { email: email.toLowerCase() } });
    }
    async findById(id) {
        if (!(0, uuid_helper_1.isUuid)(id))
            return null;
        return this.repo.findOne({ where: { id, activo: true } });
    }
    async create(email, passwordHash, nombre, rol = 'participant') {
        const usuario = this.repo.create({
            email: email.toLowerCase(),
            password_hash: passwordHash,
            nombre,
            rol,
        });
        return this.repo.save(usuario);
    }
    async list(filters = {}) {
        return this.repo.find({
            where: {
                activo: true,
                ...(filters.rol ? { rol: filters.rol } : {}),
            },
            order: { created_at: 'DESC' },
        });
    }
    async updateRol(id, rol) {
        return this.actualizarActivo(id, { rol });
    }
    async updatePassword(id, passwordHash) {
        return this.actualizarActivo(id, { password_hash: passwordHash });
    }
    async actualizarActivo(id, cambios) {
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.UsuarioEntity)
            .set(cambios)
            .where('id = :id AND activo = true', { id })
            .returning('*')
            .execute();
        return (0, raw_rows_1.primeraFila)(resultado);
    }
};
exports.UsersRepository = UsersRepository;
exports.UsersRepository = UsersRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.UsuarioEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], UsersRepository);
//# sourceMappingURL=users.repository.js.map