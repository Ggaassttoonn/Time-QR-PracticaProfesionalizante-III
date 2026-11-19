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
var EstacionamientoEntity_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EstacionamientoEntity = void 0;
const typeorm_1 = require("typeorm");
const evento_entity_1 = require("./evento.entity");
let EstacionamientoEntity = EstacionamientoEntity_1 = class EstacionamientoEntity {
    id;
    evento_id;
    nombre;
    lugar;
    capacidad;
    ocupados;
    precio;
    estado;
    zonas;
    created_at;
    updated_at;
    evento;
    static fromRow(row) {
        return Object.assign(new EstacionamientoEntity_1(), row);
    }
    lugaresDisponibles() {
        return Math.max(0, this.capacidad - this.ocupados);
    }
    estaDisponible() {
        return this.estado === 'disponible' && this.lugaresDisponibles() > 0;
    }
    getPrecioNumerico() {
        return Number(this.precio) || 0;
    }
    estaCerrado() {
        return this.estado === 'cerrado';
    }
    registrarIngreso() {
        if (this.estaCerrado() || this.estado === 'lleno')
            return null;
        if (this.lugaresDisponibles() <= 0)
            return null;
        return this.ocupacionCon(Number(this.ocupados) + 1);
    }
    registrarEgreso() {
        if (Number(this.ocupados) <= 0)
            return null;
        return this.ocupacionCon(Number(this.ocupados) - 1);
    }
    ocupacionCon(ocupados) {
        const capacidad = Number(this.capacidad);
        return {
            ocupados,
            estado: ocupados >= capacidad ? 'lleno' : 'disponible',
            libres: Math.max(capacidad - ocupados, 0),
        };
    }
};
exports.EstacionamientoEntity = EstacionamientoEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], EstacionamientoEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], EstacionamientoEntity.prototype, "evento_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160 }),
    __metadata("design:type", String)
], EstacionamientoEntity.prototype, "nombre", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200 }),
    __metadata("design:type", String)
], EstacionamientoEntity.prototype, "lugar", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer' }),
    __metadata("design:type", Number)
], EstacionamientoEntity.prototype, "capacidad", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer', default: 0 }),
    __metadata("design:type", Number)
], EstacionamientoEntity.prototype, "ocupados", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 12, scale: 2, default: 0 }),
    __metadata("design:type", Object)
], EstacionamientoEntity.prototype, "precio", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['disponible', 'lleno', 'cerrado'],
        enumName: 'estacionamiento_estado',
        default: 'disponible',
    }),
    __metadata("design:type", String)
], EstacionamientoEntity.prototype, "estado", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], EstacionamientoEntity.prototype, "zonas", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], EstacionamientoEntity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], EstacionamientoEntity.prototype, "updated_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => evento_entity_1.EventoEntity, (evento) => evento.estacionamientos, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'evento_id' }),
    __metadata("design:type", Object)
], EstacionamientoEntity.prototype, "evento", void 0);
exports.EstacionamientoEntity = EstacionamientoEntity = EstacionamientoEntity_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'estacionamientos' })
], EstacionamientoEntity);
//# sourceMappingURL=estacionamiento.entity.js.map