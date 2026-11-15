"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PagosModule = void 0;
const common_1 = require("@nestjs/common");
const pagos_service_1 = require("./pagos.service");
const pagos_controller_1 = require("./pagos.controller");
const pagos_repository_1 = require("./pagos.repository");
const webhook_notificaciones_repository_1 = require("./webhook-notificaciones.repository");
const eventos_module_1 = require("../eventos/eventos.module");
const entradas_module_1 = require("../entradas/entradas.module");
let PagosModule = class PagosModule {
};
exports.PagosModule = PagosModule;
exports.PagosModule = PagosModule = __decorate([
    (0, common_1.Module)({
        imports: [eventos_module_1.EventosModule, entradas_module_1.EntradasModule],
        providers: [pagos_service_1.PagosService, pagos_repository_1.PagosRepository, webhook_notificaciones_repository_1.WebhookNotificacionesRepository],
        controllers: [pagos_controller_1.PagosController],
        exports: [pagos_service_1.PagosService, pagos_repository_1.PagosRepository, webhook_notificaciones_repository_1.WebhookNotificacionesRepository],
    })
], PagosModule);
//# sourceMappingURL=pagos.module.js.map