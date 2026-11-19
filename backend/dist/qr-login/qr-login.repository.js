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
exports.QrLoginRepository = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const domain_types_1 = require("../common/domain.types");
const uuid_helper_1 = require("../common/helpers/uuid.helper");
const TTL_MINUTES = 2;
let QrLoginRepository = class QrLoginRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create() {
        const rows = await this.query(`INSERT INTO sesiones_qr (token, expires_at)
       VALUES (gen_random_uuid(), NOW() + ($1 * interval '1 minute'))
       RETURNING *`, [TTL_MINUTES]);
        return rows[0];
    }
    async findById(id) {
        const rows = await this.query(`SELECT * FROM sesiones_qr WHERE id = $1`, [id]);
        const session = rows[0];
        if (!session)
            return null;
        if (session.status === 'pending' &&
            new Date() > new Date(session.expires_at)) {
            await this.query(`UPDATE sesiones_qr SET status = 'expired' WHERE id = $1`, [id]);
            return domain_types_1.SesionQr.fromRow({ ...session, status: 'expired' });
        }
        return domain_types_1.SesionQr.fromRow(session);
    }
    async approve(id, token, usuario_id) {
        if (!(0, uuid_helper_1.isUuid)(token))
            return null;
        const rows = await this.query(`UPDATE sesiones_qr
       SET status = 'approved', usuario_id = $1
       WHERE id = $2 AND token = $3 AND status = 'pending' AND expires_at > NOW()
       RETURNING *`, [usuario_id, id, token]);
        return rows[0] ?? null;
    }
    async consumeApproved(id, token) {
        if (!(0, uuid_helper_1.isUuid)(token))
            return null;
        const rows = await this.query(`UPDATE sesiones_qr
       SET status = 'expired'
       WHERE id = $1 AND token = $2 AND status = 'approved'
       RETURNING *`, [id, token]);
        return rows[0] ?? null;
    }
};
exports.QrLoginRepository = QrLoginRepository;
exports.QrLoginRepository = QrLoginRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], QrLoginRepository);
//# sourceMappingURL=qr-login.repository.js.map