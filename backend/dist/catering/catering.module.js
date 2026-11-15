"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CateringModule = void 0;
const common_1 = require("@nestjs/common");
const catering_service_1 = require("./catering.service");
const catering_controller_1 = require("./catering.controller");
const catering_repository_1 = require("./catering.repository");
const eventos_module_1 = require("../eventos/eventos.module");
const pagos_module_1 = require("../pagos/pagos.module");
let CateringModule = class CateringModule {
};
exports.CateringModule = CateringModule;
exports.CateringModule = CateringModule = __decorate([
    (0, common_1.Module)({
        imports: [eventos_module_1.EventosModule, pagos_module_1.PagosModule],
        providers: [catering_service_1.CateringService, catering_repository_1.CateringRepository],
        controllers: [catering_controller_1.CateringController],
        exports: [catering_service_1.CateringService, catering_repository_1.CateringRepository],
    })
], CateringModule);
//# sourceMappingURL=catering.module.js.map