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
var EntradaEntity_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EntradaEntity = void 0;
const typeorm_1 = require("typeorm");
const evento_entity_1 = require("./evento.entity");
const usuario_entity_1 = require("./usuario.entity");
const acceso_entity_1 = require("./acceso.entity");
const pago_entity_1 = require("./pago.entity");
let EntradaEntity = EntradaEntity_1 = class EntradaEntity {
    id;
    token;
    evento_id;
    titular_id;
    status;
    created_at;
    expires_at;
    used_at;
    evento;
    titular;
    accesos;
    pagos;
    static fromRow(row) {
        return Object.assign(new EntradaEntity_1(), row);
    }
    estaExpirada(ahora = new Date()) {
        return this.status === 'expirada' || ahora > new Date(this.expires_at);
    }
    estaVigente(ahora = new Date()) {
        return this.status === 'valida' && !this.estaExpirada(ahora);
    }
    fueUsada() {
        return this.status === 'usada';
    }
    estaCancelada() {
        return this.status === 'cancelada';
    }
    esMostrableEnBilletera() {
        return this.status === 'valida';
    }
    perteneceA(usuarioId) {
        return this.titular_id === usuarioId;
    }
};
exports.EntradaEntity = EntradaEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], EntradaEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', unique: true }),
    __metadata("design:type", String)
], EntradaEntity.prototype, "token", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], EntradaEntity.prototype, "evento_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], EntradaEntity.prototype, "titular_id", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['valida', 'usada', 'expirada', 'cancelada'],
        enumName: 'entrada_status',
        default: 'valida',
    }),
    __metadata("design:type", String)
], EntradaEntity.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], EntradaEntity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], EntradaEntity.prototype, "expires_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], EntradaEntity.prototype, "used_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => evento_entity_1.EventoEntity, (evento) => evento.entradas, {
        onDelete: 'RESTRICT',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'evento_id' }),
    __metadata("design:type", evento_entity_1.EventoEntity)
], EntradaEntity.prototype, "evento", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => usuario_entity_1.UsuarioEntity, (usuario) => usuario.entradas, {
        onDelete: 'RESTRICT',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'titular_id' }),
    __metadata("design:type", usuario_entity_1.UsuarioEntity)
], EntradaEntity.prototype, "titular", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => acceso_entity_1.AccesoEntity, (acceso) => acceso.entrada),
    __metadata("design:type", Array)
], EntradaEntity.prototype, "accesos", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => pago_entity_1.PagoEntity, (pago) => pago.entrada),
    __metadata("design:type", Array)
], EntradaEntity.prototype, "pagos", void 0);
exports.EntradaEntity = EntradaEntity = EntradaEntity_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'entradas' })
], EntradaEntity);
//# sourceMappingURL=entrada.entity.js.map