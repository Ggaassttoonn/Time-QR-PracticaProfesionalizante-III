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
const pg_1 = require("pg");
const uuid_helper_1 = require("../common/helpers/uuid.helper");
let UsersRepository = class UsersRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async findByEmail(email) {
        const rows = await this.query('SELECT * FROM usuarios WHERE email = $1 AND activo = true', [email.toLowerCase()]);
        return rows[0] ?? null;
    }
    async findByEmailIncludingInactive(email) {
        const rows = await this.query('SELECT * FROM usuarios WHERE email = $1', [email.toLowerCase()]);
        return rows[0] ?? null;
    }
    async findById(id) {
        if (!(0, uuid_helper_1.isUuid)(id))
            return null;
        const rows = await this.query('SELECT * FROM usuarios WHERE id = $1 AND activo = true', [id]);
        return rows[0] ?? null;
    }
    async create(email, passwordHash, nombre, rol = 'participant') {
        const rows = await this.query(`INSERT INTO usuarios (email, password_hash, nombre, rol)
       VALUES ($1, $2, $3, $4)
       RETURNING *`, [email.toLowerCase(), passwordHash, nombre, rol]);
        return rows[0];
    }
    async list(filters = {}) {
        const conditions = ['activo = true'];
        const values = [];
        if (filters.rol) {
            values.push(filters.rol);
            conditions.push(`rol = $${values.length}`);
        }
        const rows = await this.query(`SELECT * FROM usuarios WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`, values);
        return rows;
    }
    async updateRol(id, rol) {
        const rows = await this.query('UPDATE usuarios SET rol = $1 WHERE id = $2 AND activo = true RETURNING *', [rol, id]);
        return rows[0] ?? null;
    }
    async updatePassword(id, passwordHash) {
        const rows = await this.query('UPDATE usuarios SET password_hash = $1 WHERE id = $2 AND activo = true RETURNING *', [passwordHash, id]);
        return rows[0] ?? null;
    }
};
exports.UsersRepository = UsersRepository;
exports.UsersRepository = UsersRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], UsersRepository);
//# sourceMappingURL=users.repository.js.map