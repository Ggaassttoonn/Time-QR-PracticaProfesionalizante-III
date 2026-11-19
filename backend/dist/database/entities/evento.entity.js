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
var EventoEntity_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventoEntity = void 0;
const typeorm_1 = require("typeorm");
const usuario_entity_1 = require("./usuario.entity");
const entrada_entity_1 = require("./entrada.entity");
const catering_entity_1 = require("./catering.entity");
const estacionamiento_entity_1 = require("./estacionamiento.entity");
const pago_entity_1 = require("./pago.entity");
const acceso_entity_1 = require("./acceso.entity");
let EventoEntity = EventoEntity_1 = class EventoEntity {
    id;
    organizador_id;
    nombre;
    descripcion;
    lugar;
    direccion;
    fecha_hora;
    entradas_disponibles;
    aforo;
    imagen_url;
    ticket_imagen_url;
    precio;
    estado;
    tiene_catering;
    tiene_estacionamiento;
    created_at;
    updated_at;
    organizador;
    entradas;
    itemsCatering;
    estacionamientos;
    pagos;
    accesos;
    static fromRow(row) {
        const entity = Object.assign(new EventoEntity_1(), row);
        if (entity.aforo === undefined &&
            entity.entradas_disponibles !== undefined) {
            entity.aforo = entity.entradas_disponibles;
        }
        return entity;
    }
    estaPublicado() {
        return this.estado === 'publicado';
    }
    estaCancelado() {
        return this.estado === 'cancelado';
    }
    getPrecioNumerico() {
        const n = Number(this.precio);
        return Number.isFinite(n) && n > 0 ? n : 0;
    }
    esGratuito() {
        return this.getPrecioNumerico() === 0;
    }
    getCupoDisponible() {
        return this.entradas_disponibles ?? this.aforo ?? 0;
    }
    tieneCupo() {
        return this.getCupoDisponible() > 0;
    }
    puedeEmitirEntradas() {
        return this.estaPublicado() && this.tieneCupo();
    }
    esGestionadoPor(usuario) {
        return usuario.puedeGestionarEvento(this.organizador_id);
    }
    esVisiblePara(usuario) {
        if (this.estaPublicado())
            return true;
        if (!usuario)
            return false;
        return this.esGestionadoPor(usuario);
    }
};
exports.EventoEntity = EventoEntity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], EventoEntity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], EventoEntity.prototype, "organizador_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160 }),
    __metadata("design:type", String)
], EventoEntity.prototype, "nombre", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], EventoEntity.prototype, "descripcion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200 }),
    __metadata("design:type", String)
], EventoEntity.prototype, "lugar", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 300, nullable: true }),
    __metadata("design:type", Object)
], EventoEntity.prototype, "direccion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], EventoEntity.prototype, "fecha_hora", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer' }),
    __metadata("design:type", Number)
], EventoEntity.prototype, "entradas_disponibles", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], EventoEntity.prototype, "imagen_url", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], EventoEntity.prototype, "ticket_imagen_url", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 12, scale: 2, default: 0 }),
    __metadata("design:type", Object)
], EventoEntity.prototype, "precio", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['borrador', 'publicado', 'cancelado'],
        enumName: 'evento_estado',
        default: 'borrador',
    }),
    __metadata("design:type", String)
], EventoEntity.prototype, "estado", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], EventoEntity.prototype, "tiene_catering", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], EventoEntity.prototype, "tiene_estacionamiento", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], EventoEntity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], EventoEntity.prototype, "updated_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => usuario_entity_1.UsuarioEntity, (usuario) => usuario.eventosOrganizados, {
        onDelete: 'RESTRICT',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'organizador_id' }),
    __metadata("design:type", usuario_entity_1.UsuarioEntity)
], EventoEntity.prototype, "organizador", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => entrada_entity_1.EntradaEntity, (entrada) => entrada.evento),
    __metadata("design:type", Array)
], EventoEntity.prototype, "entradas", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => catering_entity_1.CateringEntity, (item) => item.evento),
    __metadata("design:type", Array)
], EventoEntity.prototype, "itemsCatering", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => estacionamiento_entity_1.EstacionamientoEntity, (est) => est.evento),
    __metadata("design:type", Array)
], EventoEntity.prototype, "estacionamientos", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => pago_entity_1.PagoEntity, (pago) => pago.evento),
    __metadata("design:type", Array)
], EventoEntity.prototype, "pagos", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => acceso_entity_1.AccesoEntity, (acceso) => acceso.evento),
    __metadata("design:type", Array)
], EventoEntity.prototype, "accesos", void 0);
exports.EventoEntity = EventoEntity = EventoEntity_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'eventos' })
], EventoEntity);
//# sourceMappingURL=evento.entity.js.map