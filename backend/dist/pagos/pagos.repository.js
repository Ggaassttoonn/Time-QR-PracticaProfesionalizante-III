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
const typeorm_2 = require("typeorm");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
let PagosRepository = class PagosRepository {
    repo;
    usuarios;
    dataSource;
    constructor(repo, usuarios, dataSource) {
        this.repo = repo;
        this.usuarios = usuarios;
        this.dataSource = dataSource;
    }
    async create(input) {
        const pago = this.repo.create({
            concepto: input.concepto,
            referencia_id: input.referencia_id,
            evento_id: input.evento_id ?? null,
            usuario_id: input.usuario_id,
            monto: input.monto,
        });
        return this.repo.save(pago);
    }
    async findById(id) {
        return this.repo.findOne({ where: { id } });
    }
    async getMpCustomerId(usuarioId) {
        const usuario = await this.usuarios.findOne({
            where: { id: usuarioId },
            select: { id: true, mp_customer_id: true },
        });
        return usuario?.mp_customer_id ?? null;
    }
    async setMpCustomerId(usuarioId, customerId) {
        await this.usuarios.update({ id: usuarioId }, { mp_customer_id: customerId });
    }
    async setPreference(id, mpPreferenceId) {
        await this.repo.update({ id }, { mp_preference_id: mpPreferenceId });
        return (await this.findById(id));
    }
    async marcarAprobado(id, entradaId, mpPaymentId) {
        return this.marcarAprobadoConClient(this.repo.manager, id, entradaId, mpPaymentId);
    }
    async marcarRechazado(id, mpPaymentId, detalle) {
        return this.marcarRechazadoConClient(this.repo.manager, id, mpPaymentId, detalle);
    }
    async findByMpPaymentId(mpPaymentId) {
        return this.repo.findOne({ where: { mp_payment_id: mpPaymentId } });
    }
    async listAprobadosByUsuario(usuarioId) {
        return this.repo.find({
            where: { usuario_id: usuarioId, estado: 'aprobado' },
            order: { created_at: 'DESC' },
        });
    }
    async listAprobadosByUsuarioConRelaciones(usuarioId) {
        return this.repo
            .createQueryBuilder('pago')
            .leftJoinAndSelect('pago.entrada', 'entrada')
            .leftJoinAndSelect('entrada.evento', 'entradaEvento')
            .leftJoinAndSelect('pago.evento', 'evento')
            .where('pago.usuario_id = :usuarioId', { usuarioId })
            .andWhere('pago.estado = :estado', { estado: 'aprobado' })
            .orderBy('pago.created_at', 'DESC')
            .getMany();
    }
    async findByEntradaId(entradaId) {
        return this.repo.findOne({
            where: { entrada_id: entradaId, estado: 'aprobado' },
            order: { created_at: 'DESC' },
        });
    }
    async marcarUsado(id) {
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.PagoEntity)
            .set({ usado_at: () => 'NOW()' })
            .where("id = :id AND estado = 'aprobado' AND usado_at IS NULL", { id })
            .returning('*')
            .execute();
        return (0, raw_rows_1.primeraFila)(resultado);
    }
    async findLatestByUsuarioYReferencia(usuarioId, concepto, referenciaId) {
        return this.repo.findOne({
            where: {
                usuario_id: usuarioId,
                concepto,
                referencia_id: referenciaId,
            },
            order: { created_at: 'DESC' },
        });
    }
    async transaction(fn) {
        return this.dataSource.transaction(fn);
    }
    async lockPendienteConClient(em, id) {
        return em.findOne(entities_1.PagoEntity, {
            where: { id },
            lock: { mode: 'pessimistic_write' },
        });
    }
    async marcarAprobadoConClient(em, id, entradaId, mpPaymentId) {
        const resultado = await em
            .createQueryBuilder()
            .update(entities_1.PagoEntity)
            .set({
            estado: 'aprobado',
            entrada_id: entradaId,
            mp_payment_id: mpPaymentId,
            detalle: null,
        })
            .where("id = :id AND estado = 'pendiente'", { id })
            .returning('*')
            .execute();
        return (0, raw_rows_1.filaDevuelta)(resultado);
    }
    async bloquearAprobadoConClient(em, id) {
        return em.findOne(entities_1.PagoEntity, {
            where: { id, estado: 'aprobado' },
            lock: { mode: 'pessimistic_write' },
        });
    }
    async marcarReembolsadoConClient(em, id, mpRefundId) {
        const resultado = await em
            .createQueryBuilder()
            .update(entities_1.PagoEntity)
            .set({
            estado: 'reembolsado',
            mp_refund_id: mpRefundId,
            reembolsado_at: () => 'NOW()',
        })
            .where('id = :id', { id })
            .returning('*')
            .execute();
        return (0, raw_rows_1.filaDevuelta)(resultado);
    }
    async marcarRechazadoConClient(em, id, mpPaymentId, detalle) {
        const resultado = await em
            .createQueryBuilder()
            .update(entities_1.PagoEntity)
            .set({ estado: 'rechazado', mp_payment_id: mpPaymentId, detalle })
            .where("id = :id AND estado = 'pendiente'", { id })
            .returning('*')
            .execute();
        return (0, raw_rows_1.filaDevuelta)(resultado);
    }
};
exports.PagosRepository = PagosRepository;
exports.PagosRepository = PagosRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.PagoEntity)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.UsuarioEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource])
], PagosRepository);
//# sourceMappingURL=pagos.repository.js.map