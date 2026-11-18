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
var PagoEntity_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PagoEntity = void 0;
const typeorm_1 = require("typeorm");
const usuario_entity_1 = require("./usuario.entity");
const evento_entity_1 = require("./evento.entity");
const entrada_entity_1 = require("./entrada.entity");
let PagoEntity = PagoEntity_1 = class PagoEntity {
    id;
    concepto;
    referencia_id;
    evento_id;
    usuario_id;
    entrada_id;
    monto;
    estado;
    mp_preference_id;
    mp_payment_id;
    mp_refund_id;
    reembolsado_at;
    detalle;
    usado_at;
    created_at;
    updated_at;
    usuario;
    evento;
    entrada;
    static fromRow(row) {
        return Object.assign(new PagoEntity_1(), row);
    }
    estaAprobado() {
        return this.estado === 'aprobado';
    }
    estaPendiente() {
        return this.estado === 'pendiente';
    }
    fueUsado() {
        return this.usado_at !== null && this.usado_at !== undefined;
    }
    getMontoNumerico() {
        return Number(this.monto) || 0;
    }
    perteneceA(usuarioId) {
        return this.usuario_id === usuarioId;
    }
    esConsumoDisponibleEnBilletera() {
        return this.estaAprobado() && !this.fueUsado();
    }
};
exports.PagoEntity = PagoEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], PagoEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60 }),
    __metadata("design:type", String)
], PagoEntity.prototype, "concepto", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "referencia_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "evento_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], PagoEntity.prototype, "usuario_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "entrada_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 12, scale: 2 }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "monto", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['pendiente', 'aprobado', 'rechazado', 'reembolsado'],
        enumName: 'pago_estado',
        default: 'pendiente',
    }),
    __metadata("design:type", String)
], PagoEntity.prototype, "estado", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "mp_preference_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "mp_payment_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "mp_refund_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "reembolsado_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "detalle", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "usado_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], PagoEntity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], PagoEntity.prototype, "updated_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => usuario_entity_1.UsuarioEntity, (usuario) => usuario.pagos, {
        onDelete: 'RESTRICT',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'usuario_id' }),
    __metadata("design:type", usuario_entity_1.UsuarioEntity)
], PagoEntity.prototype, "usuario", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => evento_entity_1.EventoEntity, (evento) => evento.pagos, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'evento_id' }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "evento", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => entrada_entity_1.EntradaEntity, (entrada) => entrada.pagos, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'entrada_id' }),
    __metadata("design:type", Object)
], PagoEntity.prototype, "entrada", void 0);
exports.PagoEntity = PagoEntity = PagoEntity_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'pagos' })
], PagoEntity);
//# sourceMappingURL=pago.entity.js.map