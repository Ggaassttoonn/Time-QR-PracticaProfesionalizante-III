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
const pg_1 = require("pg");
let RefreshTokenRepository = class RefreshTokenRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async onModuleInit() {
        try {
            await this.pool.query(`
        CREATE TABLE IF NOT EXISTS refresh_tokens (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
          token_hash TEXT NOT NULL UNIQUE,
          revocado BOOLEAN NOT NULL DEFAULT false,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_refresh_tokens_usuario_id ON refresh_tokens(usuario_id);
        CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);
      `);
        }
        catch {
        }
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create(usuarioId, tokenHash, expiresAt) {
        const rows = await this.query(`INSERT INTO refresh_tokens (usuario_id, token_hash, expires_at)
       VALUES ($1, $2, $3)
       RETURNING *`, [usuarioId, tokenHash, expiresAt]);
        return rows[0];
    }
    async findByHash(tokenHash) {
        const rows = await this.query('SELECT * FROM refresh_tokens WHERE token_hash = $1', [tokenHash]);
        return rows[0] ?? null;
    }
    async revokeByHash(tokenHash) {
        const rows = await this.query('UPDATE refresh_tokens SET revocado = true WHERE token_hash = $1 RETURNING *', [tokenHash]);
        return rows[0] ?? null;
    }
    async revokeAllForUser(usuarioId) {
        await this.query('UPDATE refresh_tokens SET revocado = true WHERE usuario_id = $1 AND revocado = false', [usuarioId]);
    }
};
exports.RefreshTokenRepository = RefreshTokenRepository;
exports.RefreshTokenRepository = RefreshTokenRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], RefreshTokenRepository);
//# sourceMappingURL=refresh-token.repository.js.map