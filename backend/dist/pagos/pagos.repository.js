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
const typeorm_1 = require("@nestjs/typeorm");
const pg_1 = require("pg");
const typeorm_2 = require("typeorm");
const database_1 = require("../config/database");
const domain_types_1 = require("../common/domain.types");
let PagosRepository = class PagosRepository {
    pool;
    ormRepo;
    constructor(pool, ormRepo) {
        this.pool = pool;
        this.ormRepo = ormRepo;
    }
    async query(text, params) {
        const result = await this.pool.query(text, params);
        return result.rows;
    }
    async create(input) {
        const rows = await this.query(`INSERT INTO pagos (concepto, referencia_id, evento_id, usuario_id, monto)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`, [
            input.concepto,
            input.referencia_id,
            input.evento_id ?? null,
            input.usuario_id,
            input.monto,
        ]);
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
        const rows = await this.query(`SELECT * FROM pagos
       WHERE usuario_id = $1 AND estado = 'aprobado'
       ORDER BY created_at DESC`, [usuarioId]);
        return rows.map((r) => domain_types_1.Pago.fromRow(r));
    }
    async listAprobadosByUsuarioConRelaciones(usuarioId) {
        if (this.ormRepo) {
            return this.ormRepo
                .createQueryBuilder('pago')
                .leftJoinAndSelect('pago.entrada', 'entrada')
                .leftJoinAndSelect('entrada.evento', 'entradaEvento')
                .leftJoinAndSelect('pago.evento', 'evento')
                .where('pago.usuario_id = :usuarioId', { usuarioId })
                .andWhere('pago.estado = :estado', { estado: 'aprobado' })
                .orderBy('pago.created_at', 'DESC')
                .getMany();
        }
        const rows = await this.query(`SELECT p.*,
              e.id AS e_id, e.token AS e_token, e.evento_id AS e_evento_id,
              e.titular_id AS e_titular_id, e.status AS e_status,
              e.created_at AS e_created_at, e.expires_at AS e_expires_at, e.used_at AS e_used_at,
              COALESCE(ev_ent.id, ev_pag.id) AS ev_id,
              COALESCE(ev_ent.nombre, ev_pag.nombre) AS ev_nombre,
              COALESCE(ev_ent.lugar, ev_pag.lugar) AS ev_lugar,
              COALESCE(ev_ent.direccion, ev_pag.direccion) AS ev_direccion
       FROM pagos p
       LEFT JOIN entradas e ON e.id = p.entrada_id
       LEFT JOIN eventos ev_ent ON ev_ent.id = e.evento_id
       LEFT JOIN eventos ev_pag ON ev_pag.id = p.evento_id
       WHERE p.usuario_id = $1 AND p.estado = 'aprobado'
       ORDER BY p.created_at DESC`, [usuarioId]);
        return rows.map((row) => {
            const pago = domain_types_1.Pago.fromRow(row);
            if (row.e_id &&
                row.e_token &&
                row.e_evento_id &&
                row.e_titular_id &&
                row.e_status) {
                const entrada = domain_types_1.Entrada.fromRow({
                    id: row.e_id,
                    token: row.e_token,
                    evento_id: row.e_evento_id,
                    titular_id: row.e_titular_id,
                    status: row.e_status,
                    created_at: row.e_created_at ?? row.created_at,
                    expires_at: row.e_expires_at ?? row.created_at,
                    used_at: row.e_used_at,
                });
                if (row.ev_id && row.ev_nombre) {
                    entrada.evento = domain_types_1.Evento.fromRow({
                        id: row.ev_id,
                        nombre: row.ev_nombre,
                        lugar: row.ev_lugar ?? '',
                        direccion: row.ev_direccion,
                    });
                }
                pago.entrada = entrada;
            }
            if (row.ev_id && row.ev_nombre) {
                pago.evento = domain_types_1.Evento.fromRow({
                    id: row.ev_id,
                    nombre: row.ev_nombre,
                    lugar: row.ev_lugar ?? '',
                    direccion: row.ev_direccion,
                });
            }
            return pago;
        });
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
    __param(1, (0, common_1.Optional)()),
    __param(1, (0, typeorm_1.InjectRepository)(domain_types_1.Pago)),
    __metadata("design:paramtypes", [pg_1.Pool,
        typeorm_2.Repository])
], PagosRepository);
//# sourceMappingURL=pagos.repository.js.map