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
exports.RefreshTokenRepository = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
let RefreshTokenRepository = class RefreshTokenRepository {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async create(usuarioId, tokenHash, expiresAt) {
        const token = this.repo.create({
            usuario_id: usuarioId,
            token_hash: tokenHash,
            expires_at: expiresAt,
        });
        return this.repo.save(token);
    }
    async findByHash(tokenHash) {
        return this.repo.findOne({ where: { token_hash: tokenHash } });
    }
    async revokeByHash(tokenHash) {
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.RefreshTokenEntity)
            .set({ revocado: true })
            .where('token_hash = :tokenHash', { tokenHash })
            .returning('*')
            .execute();
        return (0, raw_rows_1.primeraFila)(resultado);
    }
    async revokeAllForUser(usuarioId) {
        await this.repo
            .createQueryBuilder()
            .update(entities_1.RefreshTokenEntity)
            .set({ revocado: true })
            .where('usuario_id = :usuarioId AND revocado = false', { usuarioId })
            .execute();
    }
};
exports.RefreshTokenRepository = RefreshTokenRepository;
exports.RefreshTokenRepository = RefreshTokenRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.RefreshTokenEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], RefreshTokenRepository);
//# sourceMappingURL=refresh-token.repository.js.map