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
var AccesoEntity_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccesoEntity = void 0;
const typeorm_1 = require("typeorm");
const entrada_entity_1 = require("./entrada.entity");
const evento_entity_1 = require("./evento.entity");
const usuario_entity_1 = require("./usuario.entity");
let AccesoEntity = AccesoEntity_1 = class AccesoEntity {
    id;
    entrada_id;
    evento_id;
    operador_id;
    resultado;
    detalle;
    created_at;
    entrada;
    evento;
    operador;
    static fromRow(row) {
        return Object.assign(new AccesoEntity_1(), row);
    }
    fueAceptado() {
        return this.resultado === 'aceptada';
    }
};
exports.AccesoEntity = AccesoEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], AccesoEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], AccesoEntity.prototype, "entrada_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], AccesoEntity.prototype, "evento_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], AccesoEntity.prototype, "operador_id", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['aceptada', 'rechazada', 'usada', 'expirada'],
        enumName: 'acceso_resultado',
    }),
    __metadata("design:type", String)
], AccesoEntity.prototype, "resultado", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 240, nullable: true }),
    __metadata("design:type", Object)
], AccesoEntity.prototype, "detalle", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], AccesoEntity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => entrada_entity_1.EntradaEntity, (entrada) => entrada.accesos, {
        onDelete: 'RESTRICT',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'entrada_id' }),
    __metadata("design:type", entrada_entity_1.EntradaEntity)
], AccesoEntity.prototype, "entrada", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => evento_entity_1.EventoEntity, (evento) => evento.accesos, {
        onDelete: 'RESTRICT',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'evento_id' }),
    __metadata("design:type", evento_entity_1.EventoEntity)
], AccesoEntity.prototype, "evento", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => usuario_entity_1.UsuarioEntity, (usuario) => usuario.accesosOperados, {
        onDelete: 'RESTRICT',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'operador_id' }),
    __metadata("design:type", usuario_entity_1.UsuarioEntity)
], AccesoEntity.prototype, "operador", void 0);
exports.AccesoEntity = AccesoEntity = AccesoEntity_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'accesos' })
], AccesoEntity);
//# sourceMappingURL=acceso.entity.js.map