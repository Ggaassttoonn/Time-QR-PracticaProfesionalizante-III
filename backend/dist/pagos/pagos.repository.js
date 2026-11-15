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
exports.PagosRepository = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const database_1 = require("../config/database");
let PagosRepository = class PagosRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create(input) {
        const rows = await this.query(`INSERT INTO pagos (concepto, referencia_id, evento_id, usuario_id, monto)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`, [input.concepto, input.referencia_id, input.evento_id ?? null, input.usuario_id, input.monto]);
        return rows[0];
    }
    async findById(id) {
        const rows = await this.query('SELECT * FROM pagos WHERE id = $1', [
            id,
        ]);
        return rows[0] ?? null;
    }
    async getMpCustomerId(usuarioId) {
        const rows = await this.query('SELECT mp_customer_id FROM usuarios WHERE id = $1', [usuarioId]);
        return rows[0]?.mp_customer_id ?? null;
    }
    async setMpCustomerId(usuarioId, customerId) {
        await this.query('UPDATE usuarios SET mp_customer_id = $1 WHERE id = $2', [
            customerId,
            usuarioId,
        ]);
    }
    async setPreference(id, mpPreferenceId) {
        const rows = await this.query(`UPDATE pagos SET mp_preference_id = $1 WHERE id = $2 RETURNING *`, [mpPreferenceId, id]);
        return rows[0];
    }
    async marcarAprobado(id, entradaId, mpPaymentId) {
        const rows = await this.query(`UPDATE pagos
       SET estado = 'aprobado', entrada_id = $1, mp_payment_id = $2, detalle = NULL
       WHERE id = $3 AND estado = 'pendiente'
       RETURNING *`, [entradaId, mpPaymentId, id]);
        return rows[0];
    }
    async marcarRechazado(id, mpPaymentId, detalle) {
        const rows = await this.query(`UPDATE pagos
       SET estado = 'rechazado', mp_payment_id = $1, detalle = $2
       WHERE id = $3 AND estado = 'pendiente'
       RETURNING *`, [mpPaymentId, detalle, id]);
        return rows[0];
    }
    async findByMpPaymentId(mpPaymentId) {
        const rows = await this.query('SELECT * FROM pagos WHERE mp_payment_id = $1', [mpPaymentId]);
        return rows[0] ?? null;
    }
    async listAprobadosByUsuario(usuarioId) {
        return this.query(`SELECT * FROM pagos
       WHERE usuario_id = $1 AND estado = 'aprobado'
       ORDER BY created_at DESC`, [usuarioId]);
    }
    async findByEntradaId(entradaId) {
        const rows = await this.query(`SELECT * FROM pagos
       WHERE entrada_id = $1 AND estado = 'aprobado'
       ORDER BY created_at DESC
       LIMIT 1`, [entradaId]);
        return rows[0] ?? null;
    }
    async marcarUsado(id) {
        const rows = await this.query(`UPDATE pagos SET usado_at = NOW()
       WHERE id = $1 AND estado = 'aprobado' AND usado_at IS NULL
       RETURNING *`, [id]);
        return rows[0] ?? null;
    }
    async findLatestByUsuarioYReferencia(usuarioId, concepto, referenciaId) {
        const rows = await this.query(`SELECT * FROM pagos
       WHERE usuario_id = $1 AND concepto = $2 AND referencia_id = $3
       ORDER BY created_at DESC
       LIMIT 1`, [usuarioId, concepto, referenciaId]);
        return rows[0] ?? null;
    }
    async transaction(fn) {
        return (0, database_1.transaction)(this.pool, fn);
    }
    async lockPendienteConClient(client, id) {
        const result = await client.query('SELECT * FROM pagos WHERE id = $1 FOR UPDATE', [id]);
        return result.rows[0] ?? null;
    }
    async marcarAprobadoConClient(client, id, entradaId, mpPaymentId) {
        const result = await client.query(`UPDATE pagos
       SET estado = 'aprobado', entrada_id = $1, mp_payment_id = $2, detalle = NULL
       WHERE id = $3 AND estado = 'pendiente'
       RETURNING *`, [entradaId, mpPaymentId, id]);
        return result.rows[0];
    }
    async marcarRechazadoConClient(client, id, mpPaymentId, detalle) {
        const result = await client.query(`UPDATE pagos
       SET estado = 'rechazado', mp_payment_id = $1, detalle = $2
       WHERE id = $3 AND estado = 'pendiente'
       RETURNING *`, [mpPaymentId, detalle, id]);
        return result.rows[0];
    }
};
exports.PagosRepository = PagosRepository;
exports.PagosRepository = PagosRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], PagosRepository);
//# sourceMappingURL=pagos.repository.js.map