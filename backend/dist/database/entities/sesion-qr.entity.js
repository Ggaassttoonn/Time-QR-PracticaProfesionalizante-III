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
var SesionQrEntity_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SesionQrEntity = void 0;
const typeorm_1 = require("typeorm");
const usuario_entity_1 = require("./usuario.entity");
let SesionQrEntity = SesionQrEntity_1 = class SesionQrEntity {
    id;
    token;
    usuario_id;
    status;
    created_at;
    expires_at;
    usuario;
    static fromRow(row) {
        return Object.assign(new SesionQrEntity_1(), row);
    }
    estaExpirada(ahora = new Date()) {
        return this.status === 'expired' || ahora > new Date(this.expires_at);
    }
    estaAprobada() {
        return this.status === 'approved';
    }
};
exports.SesionQrEntity = SesionQrEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SesionQrEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], SesionQrEntity.prototype, "token", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], SesionQrEntity.prototype, "usuario_id", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['pending', 'approved', 'expired'],
        enumName: 'sesion_qr_status',
        default: 'pending',
    }),
    __metadata("design:type", String)
], SesionQrEntity.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], SesionQrEntity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], SesionQrEntity.prototype, "expires_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => usuario_entity_1.UsuarioEntity, (usuario) => usuario.sesionesQr, {
        nullable: true,
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'usuario_id' }),
    __metadata("design:type", Object)
], SesionQrEntity.prototype, "usuario", void 0);
exports.SesionQrEntity = SesionQrEntity = SesionQrEntity_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'sesiones_qr' })
], SesionQrEntity);
//# sourceMappingURL=sesion-qr.entity.js.map