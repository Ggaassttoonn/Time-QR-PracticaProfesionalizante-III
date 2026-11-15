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
exports.GenerateQrDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
class GenerateQrDto {
    text;
    width;
    margin;
    dark;
    light;
}
exports.GenerateQrDto = GenerateQrDto;
__decorate([
    (0, class_validator_1.IsString)({ message: 'texto QR invalido' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'texto QR requerido' }),
    (0, class_validator_1.MaxLength)(1000, { message: 'texto QR demasiado largo' }),
    __metadata("design:type", String)
], GenerateQrDto.prototype, "text", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'width debe ser un entero' }),
    (0, class_validator_1.Min)(64, { message: 'width minimo es 64' }),
    (0, class_validator_1.Max)(1024, { message: 'width maximo es 1024' }),
    __metadata("design:type", Number)
], GenerateQrDto.prototype, "width", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'margin debe ser un entero' }),
    (0, class_validator_1.Min)(0, { message: 'margin minimo es 0' }),
    (0, class_validator_1.Max)(10, { message: 'margin maximo es 10' }),
    __metadata("design:type", Number)
], GenerateQrDto.prototype, "margin", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'color dark invalido' }),
    __metadata("design:type", String)
], GenerateQrDto.prototype, "dark", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'color light invalido' }),
    __metadata("design:type", String)
], GenerateQrDto.prototype, "light", void 0);
//# sourceMappingURL=generate-qr.dto.js.map