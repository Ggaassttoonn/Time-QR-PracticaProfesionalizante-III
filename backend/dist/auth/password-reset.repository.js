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
const pg_1 = require("pg");
let PasswordResetRepository = class PasswordResetRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create(usuarioId, token, expiresAt) {
        const rows = await this.query(`INSERT INTO tokens_recuperacion (usuario_id, token, expires_at)
       VALUES ($1, $2, $3)
       RETURNING *`, [usuarioId, token, expiresAt]);
        return rows[0];
    }
    async findByToken(token) {
        const rows = await this.query('SELECT * FROM tokens_recuperacion WHERE token = $1', [token]);
        return rows[0] ?? null;
    }
    async markUsed(token) {
        const rows = await this.query('UPDATE tokens_recuperacion SET usado = true WHERE token = $1 RETURNING *', [token]);
        return rows[0] ?? null;
    }
    async invalidateForUser(usuarioId) {
        await this.query('UPDATE tokens_recuperacion SET usado = true WHERE usuario_id = $1 AND usado = false', [usuarioId]);
    }
};
exports.PasswordResetRepository = PasswordResetRepository;
exports.PasswordResetRepository = PasswordResetRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], PasswordResetRepository);
//# sourceMappingURL=password-reset.repository.js.map