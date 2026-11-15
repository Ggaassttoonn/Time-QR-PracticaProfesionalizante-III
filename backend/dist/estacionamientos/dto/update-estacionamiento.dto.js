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
exports.UpdateEstacionamientoDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
const create_estacionamiento_dto_1 = require("./create-estacionamiento.dto");
class UpdateEstacionamientoDto {
    evento_id;
    nombre;
    lugar;
    capacidad;
    ocupados;
    precio;
    estado;
    zonas;
}
exports.UpdateEstacionamientoDto = UpdateEstacionamientoDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4', { message: 'evento_id invalido' }),
    __metadata("design:type", String)
], UpdateEstacionamientoDto.prototype, "evento_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'nombre invalido' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'nombre invalido' }),
    (0, class_validator_1.MaxLength)(120, { message: 'nombre invalido' }),
    __metadata("design:type", String)
], UpdateEstacionamientoDto.prototype, "nombre", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'lugar invalido' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'lugar invalido' }),
    (0, class_validator_1.MaxLength)(200, { message: 'lugar invalido' }),
    __metadata("design:type", String)
], UpdateEstacionamientoDto.prototype, "lugar", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'capacidad debe ser un entero mayor a 0' }),
    (0, class_validator_1.Min)(1, { message: 'capacidad debe ser un entero mayor a 0' }),
    __metadata("design:type", Number)
], UpdateEstacionamientoDto.prototype, "capacidad", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'ocupados debe ser un entero mayor o igual a 0' }),
    (0, class_validator_1.Min)(0, { message: 'ocupados debe ser un entero mayor o igual a 0' }),
    __metadata("design:type", Number)
], UpdateEstacionamientoDto.prototype, "ocupados", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: 'precio debe ser un numero' }),
    (0, class_validator_1.Min)(0, { message: 'precio debe ser mayor o igual a 0' }),
    __metadata("design:type", Number)
], UpdateEstacionamientoDto.prototype, "precio", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(create_estacionamiento_dto_1.ESTACIONAMIENTO_ESTADOS, { message: 'estado invalido' }),
    __metadata("design:type", String)
], UpdateEstacionamientoDto.prototype, "estado", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)({ message: 'zonas invalidas' }),
    __metadata("design:type", Array)
], UpdateEstacionamientoDto.prototype, "zonas", void 0);
//# sourceMappingURL=update-estacionamiento.dto.js.map