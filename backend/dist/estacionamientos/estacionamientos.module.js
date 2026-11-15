"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EstacionamientosModule = void 0;
const common_1 = require("@nestjs/common");
const estacionamientos_service_1 = require("./estacionamientos.service");
const estacionamientos_controller_1 = require("./estacionamientos.controller");
const estacionamientos_repository_1 = require("./estacionamientos.repository");
const pagos_module_1 = require("../pagos/pagos.module");
const eventos_module_1 = require("../eventos/eventos.module");
let EstacionamientosModule = class EstacionamientosModule {
};
exports.EstacionamientosModule = EstacionamientosModule;
exports.EstacionamientosModule = EstacionamientosModule = __decorate([
    (0, common_1.Module)({
        imports: [pagos_module_1.PagosModule, eventos_module_1.EventosModule],
        providers: [estacionamientos_service_1.EstacionamientosService, estacionamientos_repository_1.EstacionamientosRepository],
        controllers: [estacionamientos_controller_1.EstacionamientosController],
        exports: [estacionamientos_service_1.EstacionamientosService, estacionamientos_repository_1.EstacionamientosRepository],
    })
], EstacionamientosModule);
//# sourceMappingURL=estacionamientos.module.js.map