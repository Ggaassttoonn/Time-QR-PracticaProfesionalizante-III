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
var UsuarioEntity_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsuarioEntity = void 0;
const typeorm_1 = require("typeorm");
const evento_entity_1 = require("./evento.entity");
const entrada_entity_1 = require("./entrada.entity");
const pago_entity_1 = require("./pago.entity");
const acceso_entity_1 = require("./acceso.entity");
const sesion_qr_entity_1 = require("./sesion-qr.entity");
let UsuarioEntity = UsuarioEntity_1 = class UsuarioEntity {
    id;
    email;
    password_hash;
    nombre;
    rol;
    activo;
    mp_customer_id;
    created_at;
    updated_at;
    eventosOrganizados;
    entradas;
    pagos;
    accesosOperados;
    sesionesQr;
    static fromRow(row) {
        return Object.assign(new UsuarioEntity_1(), row);
    }
    estaActivo() {
        return this.activo !== false;
    }
    esAdmin() {
        return this.rol === 'admin';
    }
    esOrganizador() {
        return this.rol === 'organizer';
    }
    tieneRol(...roles) {
        return roles.includes(this.rol);
    }
    puedeGestionarEvento(organizadorId) {
        return (this.esAdmin() || (this.esOrganizador() && this.id === organizadorId));
    }
    puedeValidarEntradas(organizadorId) {
        if (this.esAdmin() || this.rol === 'staff') {
            return true;
        }
        if (organizadorId) {
            return this.puedeGestionarEvento(organizadorId);
        }
        return this.esOrganizador();
    }
    puedeComprarEntradas() {
        return this.rol !== 'organizer';
    }
    toPublico() {
        return {
            id: this.id,
            email: this.email,
            name: this.nombre,
            rol: this.rol,
        };
    }
};
exports.UsuarioEntity = UsuarioEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], UsuarioEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, unique: true }),
    __metadata("design:type", String)
], UsuarioEntity.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], UsuarioEntity.prototype, "password_hash", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], UsuarioEntity.prototype, "nombre", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['admin', 'organizer', 'staff', 'participant'],
        enumName: 'rol',
        default: 'participant',
    }),
    __metadata("design:type", String)
], UsuarioEntity.prototype, "rol", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], UsuarioEntity.prototype, "activo", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], UsuarioEntity.prototype, "mp_customer_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], UsuarioEntity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], UsuarioEntity.prototype, "updated_at", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => evento_entity_1.EventoEntity, (evento) => evento.organizador),
    __metadata("design:type", Array)
], UsuarioEntity.prototype, "eventosOrganizados", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => entrada_entity_1.EntradaEntity, (entrada) => entrada.titular),
    __metadata("design:type", Array)
], UsuarioEntity.prototype, "entradas", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => pago_entity_1.PagoEntity, (pago) => pago.usuario),
    __metadata("design:type", Array)
], UsuarioEntity.prototype, "pagos", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => acceso_entity_1.AccesoEntity, (acceso) => acceso.operador),
    __metadata("design:type", Array)
], UsuarioEntity.prototype, "accesosOperados", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => sesion_qr_entity_1.SesionQrEntity, (sesion) => sesion.usuario),
    __metadata("design:type", Array)
], UsuarioEntity.prototype, "sesionesQr", void 0);
exports.UsuarioEntity = UsuarioEntity = UsuarioEntity_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'usuarios' })
], UsuarioEntity);
//# sourceMappingURL=usuario.entity.js.map