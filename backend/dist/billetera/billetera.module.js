"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BilleteraModule = void 0;
const common_1 = require("@nestjs/common");
const billetera_service_1 = require("./billetera.service");
const billetera_controller_1 = require("./billetera.controller");
const pagos_module_1 = require("../pagos/pagos.module");
const entradas_module_1 = require("../entradas/entradas.module");
const catering_module_1 = require("../catering/catering.module");
const estacionamientos_module_1 = require("../estacionamientos/estacionamientos.module");
let BilleteraModule = class BilleteraModule {
};
exports.BilleteraModule = BilleteraModule;
exports.BilleteraModule = BilleteraModule = __decorate([
    (0, common_1.Module)({
        imports: [
            pagos_module_1.PagosModule,
            entradas_module_1.EntradasModule,
            catering_module_1.CateringModule,
            estacionamientos_module_1.EstacionamientosModule,
        ],
        providers: [billetera_service_1.BilleteraService],
        controllers: [billetera_controller_1.BilleteraController],
    })
], BilleteraModule);
//# sourceMappingURL=billetera.module.js.map