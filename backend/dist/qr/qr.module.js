"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QrModule = void 0;
const common_1 = require("@nestjs/common");
const qr_service_1 = require("./qr.service");
const qr_controller_1 = require("./qr.controller");
const entradas_module_1 = require("../entradas/entradas.module");
const estacionamientos_module_1 = require("../estacionamientos/estacionamientos.module");
const catering_module_1 = require("../catering/catering.module");
const eventos_module_1 = require("../eventos/eventos.module");
const qr_login_module_1 = require("../qr-login/qr-login.module");
const pagos_module_1 = require("../pagos/pagos.module");
let QrModule = class QrModule {
};
exports.QrModule = QrModule;
exports.QrModule = QrModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        imports: [
            entradas_module_1.EntradasModule,
            estacionamientos_module_1.EstacionamientosModule,
            catering_module_1.CateringModule,
            eventos_module_1.EventosModule,
            qr_login_module_1.QrLoginModule,
            pagos_module_1.PagosModule,
        ],
        providers: [qr_service_1.QrService],
        controllers: [qr_controller_1.QrController],
        exports: [qr_service_1.QrService],
    })
], QrModule);
//# sourceMappingURL=qr.module.js.map