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
var CateringEntity_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CateringEntity = void 0;
const typeorm_1 = require("typeorm");
const evento_entity_1 = require("./evento.entity");
let CateringEntity = CateringEntity_1 = class CateringEntity {
    id;
    evento_id;
    categoria;
    nombre;
    descripcion;
    precio;
    imagen_url;
    activo;
    created_at;
    updated_at;
    evento;
    static fromRow(row) {
        return Object.assign(new CateringEntity_1(), row);
    }
    estaDisponible() {
        return this.activo !== false;
    }
    getPrecioNumerico() {
        return Number(this.precio) || 0;
    }
};
exports.CateringEntity = CateringEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], CateringEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], CateringEntity.prototype, "evento_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60 }),
    __metadata("design:type", String)
], CateringEntity.prototype, "categoria", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160 }),
    __metadata("design:type", String)
], CateringEntity.prototype, "nombre", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], CateringEntity.prototype, "descripcion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 12, scale: 2, default: 0 }),
    __metadata("design:type", Object)
], CateringEntity.prototype, "precio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], CateringEntity.prototype, "imagen_url", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], CateringEntity.prototype, "activo", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], CateringEntity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], CateringEntity.prototype, "updated_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => evento_entity_1.EventoEntity, (evento) => evento.itemsCatering, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'evento_id' }),
    __metadata("design:type", evento_entity_1.EventoEntity)
], CateringEntity.prototype, "evento", void 0);
exports.CateringEntity = CateringEntity = CateringEntity_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'catering' })
], CateringEntity);
//# sourceMappingURL=catering.entity.js.map