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
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateEventoDto = void 0;
const class_validator_1 = require("class-validator");
class UpdateEventoDto {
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
    tiene_catering;
    tiene_estacionamiento;
}
exports.UpdateEventoDto = UpdateEventoDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'nombre invalido' }),
    __metadata("design:type", String)
], UpdateEventoDto.prototype, "nombre", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'descripcion invalida' }),
    __metadata("design:type", String)
], UpdateEventoDto.prototype, "descripcion", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'lugar invalido' }),
    __metadata("design:type", String)
], UpdateEventoDto.prototype, "lugar", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'direccion invalida' }),
    __metadata("design:type", String)
], UpdateEventoDto.prototype, "direccion", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsISO8601)({}, { message: 'fecha_hora invalida' }),
    __metadata("design:type", String)
], UpdateEventoDto.prototype, "fecha_hora", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)({ message: 'entradas_disponibles debe ser un entero' }),
    (0, class_validator_1.Min)(1, { message: 'entradas_disponibles debe ser mayor a 0' }),
    __metadata("design:type", Number)
], UpdateEventoDto.prototype, "entradas_disponibles", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)({ message: 'aforo debe ser un entero' }),
    (0, class_validator_1.Min)(1, { message: 'aforo debe ser mayor a 0' }),
    __metadata("design:type", Number)
], UpdateEventoDto.prototype, "aforo", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'imagen_url invalida' }),
    __metadata("design:type", String)
], UpdateEventoDto.prototype, "imagen_url", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'ticket_imagen_url invalida' }),
    __metadata("design:type", String)
], UpdateEventoDto.prototype, "ticket_imagen_url", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({}, { message: 'precio debe ser numerico' }),
    (0, class_validator_1.Min)(0, { message: 'precio no puede ser negativo' }),
    __metadata("design:type", Number)
], UpdateEventoDto.prototype, "precio", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)({ message: 'tiene_catering debe ser booleano' }),
    __metadata("design:type", Boolean)
], UpdateEventoDto.prototype, "tiene_catering", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)({ message: 'tiene_estacionamiento debe ser booleano' }),
    __metadata("design:type", Boolean)
], UpdateEventoDto.prototype, "tiene_estacionamiento", void 0);
//# sourceMappingURL=update-evento.dto.js.map