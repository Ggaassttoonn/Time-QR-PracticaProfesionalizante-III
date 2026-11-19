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
exports.PasswordResetRepository = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
let PasswordResetRepository = class PasswordResetRepository {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async create(usuarioId, token, expiresAt) {
        const registro = this.repo.create({
            usuario_id: usuarioId,
            token,
            expires_at: expiresAt,
        });
        return this.repo.save(registro);
    }
    async findByToken(token) {
        return this.repo.findOne({ where: { token } });
    }
    async markUsed(token) {
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.TokenRecuperacionEntity)
            .set({ usado: true })
            .where('token = :token', { token })
            .returning('*')
            .execute();
        return (0, raw_rows_1.primeraFila)(resultado);
    }
    async invalidateForUser(usuarioId) {
        await this.repo
            .createQueryBuilder()
            .update(entities_1.TokenRecuperacionEntity)
            .set({ usado: true })
            .where('usuario_id = :usuarioId AND usado = false', { usuarioId })
            .execute();
    }
};
exports.PasswordResetRepository = PasswordResetRepository;
exports.PasswordResetRepository = PasswordResetRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.TokenRecuperacionEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], PasswordResetRepository);
//# sourceMappingURL=password-reset.repository.js.map